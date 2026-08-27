import os
import sqlite3
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from backend.app.core.config import Settings
from backend.app.runner.service import RunnerService
from backend.app.security.safety import ApprovalManager, RiskLevel, ToolDefinition, ToolRegistry
from scripts.nexus_runner import LocalRunner


class RunnerServiceTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        settings = Settings(
            _env_file=None,
            database_path=Path(self.temp_dir.name) / "runner.db",
            media_storage_path=Path(self.temp_dir.name) / "media",
        )
        self.service = RunnerService(settings)
        self.service.initialize()

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_pair_poll_complete_and_token_hashing(self):
        pairing = self.service.pair("Development laptop")
        node_id = pairing["node"]["id"]
        token = pairing["runner_token"]
        self.assertNotIn("token_hash", pairing["node"])
        job = self.service.create_job(node_id, "system_info", {})
        claimed = self.service.poll(node_id, token)
        self.assertEqual(claimed["id"], job["id"])
        completed = self.service.complete(node_id, token, job["id"], True, {"os": "test"})
        self.assertEqual(completed["state"], "completed")
        self.assertFalse(self.service.disable(node_id)["active"])
        with self.assertRaises(PermissionError):
            self.service.poll(node_id, "wrong-token")

    def test_safe_write_waits_for_approval(self):
        pairing = self.service.pair("Writer", ["create_text_file"])
        job = self.service.create_job(
            pairing["node"]["id"], "create_text_file", {"path": "note.txt", "content": "ok"}
        )
        self.assertEqual(job["state"], "approval_pending")
        self.assertIsNone(self.service.poll(pairing["node"]["id"], pairing["runner_token"]))
        self.service.queue_approved(job["id"])
        self.assertEqual(
            self.service.poll(pairing["node"]["id"], pairing["runner_token"])["state"],
            "running",
        )

    def test_safe_write_uses_approval_manager(self):
        pairing = self.service.pair("Approved writer", ["create_text_file"])
        job = self.service.create_job(
            pairing["node"]["id"], "create_text_file", {"path": "new.txt", "content": "ok"}
        )
        registry = ToolRegistry()
        registry.register(ToolDefinition(
            "queue_test_runner_job", "runner", RiskLevel.SAFE_WRITE, True, True,
            self.service.queue_approved,
        ))
        manager = ApprovalManager(registry, database_path=self.service.settings.database_path)
        manager.initialize()
        requested = manager.execute_or_request("queue_test_runner_job", {"job_id": job["id"]})
        self.service.set_approval(job["id"], requested["approval_id"])
        self.assertEqual(self.service.get_job(job["id"])["state"], "approval_pending")
        resolved = manager.resolve(requested["approval_id"], True)
        self.assertEqual(resolved["state"], "executed")
        self.assertEqual(self.service.get_job(job["id"])["state"], "queued")

    def test_interrupted_job_is_requeued_on_recovery(self):
        pairing = self.service.pair("Recoverable runner", ["system_info"])
        job = self.service.create_job(pairing["node"]["id"], "system_info", {})
        self.service.poll(pairing["node"]["id"], pairing["runner_token"])
        stale = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
        connection = sqlite3.connect(self.service.settings.database_path)
        try:
            connection.execute(
                "UPDATE runner_jobs SET started_at = ? WHERE id = ?", (stale, job["id"])
            )
            connection.commit()
        finally:
            connection.close()
        self.assertEqual(self.service.recover_stale_jobs(), 1)
        self.assertEqual(self.service.get_job(job["id"])["state"], "queued")


class LocalRunnerTests(unittest.TestCase):
    def test_path_boundary_and_create_only(self):
        with tempfile.TemporaryDirectory() as directory, patch.dict(os.environ, {
            "NEXUS_URL": "https://nexus.example",
            "NEXUS_RUNNER_ID": "node",
            "NEXUS_RUNNER_TOKEN": "token",
            "NEXUS_RUNNER_ROOT": directory,
        }, clear=False):
            runner = LocalRunner()
            result = runner.create_text_file("notes/new.txt", "hello")
            self.assertEqual(result["bytes"], 5)
            with self.assertRaises(FileExistsError):
                runner.create_text_file("notes/new.txt", "replace")
            with self.assertRaises(ValueError):
                runner.read_text_file("../outside.txt")
            with self.assertRaises(ValueError):
                runner.read_text_file(".env")


if __name__ == "__main__":
    unittest.main()
