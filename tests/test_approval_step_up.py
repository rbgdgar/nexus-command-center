import tempfile
import threading
import unittest
from pathlib import Path
from types import SimpleNamespace

import httpx
from pydantic import SecretStr

from backend.app.security.safety import ApprovalManager, RiskLevel, ToolDefinition, ToolRegistry
from backend.app.security.step_up import StepUpVerifier, requires_step_up
from backend.main import (
    app,
    approval_manager,
    auth_failure_limiter,
    request_limiter,
    settings,
    tool_registry,
)


PASSPHRASE = "synthetic-approval-phrase"


class StepUpVerifierTests(unittest.TestCase):
    def verifier(self, passphrase=None, token=None):
        return StepUpVerifier(SimpleNamespace(
            approval_passphrase=SecretStr(passphrase) if passphrase else None,
            access_token=token,
        ))

    def test_scope_covers_privileged_and_outward_categories(self):
        def tool(category, risk=RiskLevel.SAFE_WRITE):
            return ToolDefinition("t", category, risk, True, True, lambda: None)
        self.assertTrue(requires_step_up(tool("runner")))
        self.assertTrue(requires_step_up(tool("messaging")))
        self.assertTrue(requires_step_up(tool("infra", RiskLevel.PRIVILEGED)))
        self.assertTrue(requires_step_up(None))
        self.assertFalse(requires_step_up(tool("memory")))

    def test_enforced_remotely_and_rejects_weak_or_reused_secrets(self):
        self.assertFalse(self.verifier().enforced)
        self.assertTrue(self.verifier(token="remote-token").enforced)
        self.assertIsNotNone(self.verifier(token="remote-token").problem())
        self.assertIsNotNone(self.verifier("short", token="remote-token").problem())
        self.assertIsNotNone(self.verifier(PASSPHRASE, token=PASSPHRASE).problem())
        ready = self.verifier(PASSPHRASE, token="remote-token")
        self.assertIsNone(ready.problem())
        self.assertTrue(ready.verify(PASSPHRASE))
        self.assertFalse(ready.verify("wrong"))
        self.assertFalse(ready.verify(None))


class ApprovalClaimTests(unittest.TestCase):
    def test_concurrent_approvals_execute_once(self):
        calls = []
        barrier = threading.Barrier(4)
        registry = ToolRegistry()
        registry.register(ToolDefinition(
            "write", "test", RiskLevel.SAFE_WRITE, True, True,
            lambda: calls.append(1) or "done",
        ))
        with tempfile.TemporaryDirectory() as directory:
            manager = ApprovalManager(registry, Path(directory) / "claim.db")
            manager.initialize()
            approval_id = manager.execute_or_request("write", {})["approval_id"]
            results = []

            def decide():
                barrier.wait()
                results.append(manager.resolve(approval_id, True))

            threads = [threading.Thread(target=decide) for _ in range(4)]
            for thread in threads:
                thread.start()
            for thread in threads:
                thread.join()
            self.assertEqual(calls, [1])
            self.assertEqual(sum(1 for item in results if item), 1)
            self.assertEqual(manager.get(approval_id)["state"], "executed")


class ApprovalStepUpApiTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.original = (settings.access_token, settings.approval_passphrase)
        settings.access_token = "remote-access-token"
        settings.approval_passphrase = SecretStr(PASSPHRASE)
        self.calls = []
        tool_registry.register(ToolDefinition(
            "step_up_test_send", "messaging", RiskLevel.SAFE_WRITE, True, True,
            lambda: self.calls.append("sent") or "sent",
        ))
        tool_registry.register(ToolDefinition(
            "step_up_test_memory", "memory", RiskLevel.SAFE_WRITE, True, True,
            lambda: self.calls.append("remembered") or "remembered",
        ))
        request_limiter.reset()
        auth_failure_limiter.reset()
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="https://testserver",
            headers={"Authorization": "Bearer remote-access-token"},
        )

    async def asyncTearDown(self):
        await self.client.aclose()
        settings.access_token, settings.approval_passphrase = self.original
        tool_registry._tools.pop("step_up_test_send", None)
        tool_registry._tools.pop("step_up_test_memory", None)
        with approval_manager._connection() as connection:
            for table, column in (("approvals", "tool"), ("audit_log", "tool")):
                connection.execute(
                    f"DELETE FROM {table} WHERE {column} IN (?, ?)",
                    ("step_up_test_send", "step_up_test_memory"),
                )
        request_limiter.reset()
        auth_failure_limiter.reset()

    def pending(self, tool):
        return approval_manager.execute_or_request(tool, {})["approval_id"]

    async def decide(self, approval_id, approved=True, passphrase=None):
        headers = {"X-NEXUS-Approval": passphrase} if passphrase else {}
        return await self.client.post(
            f"/api/approvals/{approval_id}", json={"approved": approved}, headers=headers
        )

    async def test_outward_action_requires_the_passphrase(self):
        approval_id = self.pending("step_up_test_send")
        listing = (await self.client.get("/api/approvals?state=pending")).json()
        flagged = next(item for item in listing["approvals"] if item["id"] == approval_id)
        self.assertTrue(flagged["step_up_required"])
        self.assertEqual((await self.decide(approval_id)).status_code, 403)
        self.assertEqual((await self.decide(approval_id, passphrase="wrong")).status_code, 403)
        self.assertEqual(self.calls, [])
        approved = await self.decide(approval_id, passphrase=PASSPHRASE)
        self.assertEqual(approved.status_code, 200)
        self.assertEqual(approved.json()["state"], "executed")
        self.assertEqual(self.calls, ["sent"])

    async def test_denial_and_low_impact_writes_need_no_passphrase(self):
        denied = await self.decide(self.pending("step_up_test_send"), approved=False)
        self.assertEqual(denied.json()["state"], "denied")
        remembered = await self.decide(self.pending("step_up_test_memory"))
        self.assertEqual(remembered.json()["state"], "executed")
        self.assertEqual(self.calls, ["remembered"])

    async def test_missing_passphrase_configuration_refuses_remote_approval(self):
        settings.approval_passphrase = None
        response = await self.decide(self.pending("step_up_test_send"), passphrase="anything")
        self.assertEqual(response.status_code, 403)
        self.assertIn("NEXUS_APPROVAL_PASSPHRASE", response.json()["detail"])
        self.assertEqual(self.calls, [])

    async def test_repeated_wrong_passphrases_are_rate_limited(self):
        approval_id = self.pending("step_up_test_send")
        for _ in range(5):
            await self.decide(approval_id, passphrase="wrong")
        locked = await self.decide(approval_id, passphrase=PASSPHRASE)
        self.assertEqual(locked.status_code, 429)
        self.assertEqual(self.calls, [])

    async def test_public_config_hides_configuration_details(self):
        config = (await self.client.get("/api/config")).json()["approval_step_up"]
        self.assertEqual(set(config), {"enforced", "ready", "header"})


if __name__ == "__main__":
    unittest.main()
