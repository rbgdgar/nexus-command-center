import tempfile
import unittest
from pathlib import Path

from backend.app.agents.orchestration import OrchestrationService
from backend.app.models.provider import ChatModelResponse


class FakeModel:
    provider_name = "fake"
    model = "bounded-test"

    def __init__(self):
        self.calls = []

    async def chat(self, messages, tools):
        self.calls.append((messages, tools))
        return ChatModelResponse(content=f"Evidence from {messages[0]['content'][-40:]}")


class OrchestrationTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.service = OrchestrationService(Path(self.temp_dir.name) / "plans.db")
        self.service.initialize()

    async def asyncTearDown(self):
        self.temp_dir.cleanup()

    def create(self, objective="Research and review repository tests", specialists=None):
        return self.service.create_plan(
            objective, specialists or ["research", "developer"], "fake", "bounded-test",
        )

    async def test_plan_is_typed_bounded_and_uses_registered_specialists(self):
        plan = self.create()
        self.assertEqual(plan["state"], "previewed")
        self.assertEqual(plan["risk_level"], "READ_ONLY")
        self.assertEqual([step["specialist"] for step in plan["steps"]], ["research", "developer"])
        self.assertTrue(all(not step["tools_allowed"] for step in plan["steps"]))
        self.assertEqual(plan["limits"]["max_steps"], 4)
        self.assertFalse(plan["limits"]["recursive_delegation"])
        with self.assertRaises(ValueError):
            self.create(specialists=["research", "unknown"])
        with self.assertRaises(ValueError):
            self.create(specialists=["research"] * 2)

    async def test_destructive_objective_is_blocked(self):
        plan = self.create("Destroy the production database", ["devops"])
        self.assertEqual(plan["risk_level"], "DESTRUCTIVE")
        self.assertEqual(plan["state"], "blocked")
        with self.assertRaisesRegex(ValueError, "Destructive"):
            await self.service.execute(plan["id"], FakeModel(), True)

    async def test_safe_write_objective_waits_for_authorization(self):
        plan = self.create("Deploy the reviewed release", ["devops"])
        self.assertEqual(plan["risk_level"], "SAFE_WRITE")
        pending = self.service.mark_approval_pending(plan["id"], "approval-1")
        self.assertEqual(pending["state"], "approval_pending")
        with self.assertRaisesRegex(ValueError, "approval_pending"):
            await self.service.execute(plan["id"], FakeModel(), True)
        self.assertEqual(self.service.authorize(plan["id"])["state"], "authorized")

    async def test_execution_requires_confirmation_and_never_exposes_tools(self):
        plan = self.create()
        model = FakeModel()
        with self.assertRaisesRegex(ValueError, "confirmation"):
            await self.service.execute(plan["id"], model, False)
        result = await self.service.execute(plan["id"], model, True)
        self.assertEqual(result["state"], "completed")
        self.assertEqual(len(result["results"]), 2)
        self.assertEqual(len(model.calls), 3)
        self.assertTrue(all(tools == [] for _, tools in model.calls))
        self.assertIn("no tools or recursive agents", result["summary"])

    async def test_plan_executes_only_once(self):
        plan = self.create(specialists=["research"])
        await self.service.execute(plan["id"], FakeModel(), True)
        with self.assertRaisesRegex(ValueError, "cannot execute"):
            await self.service.execute(plan["id"], FakeModel(), True)


if __name__ == "__main__":
    unittest.main()
