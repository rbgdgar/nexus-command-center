import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

PROBE = """
import json
from fastapi.testclient import TestClient
from backend.main import app, approval_manager, task_scheduler
from backend.app.demo import seed_demo_data
from backend.app.core.config import get_settings
from backend.app.memory.store import list_conversations
from backend.app.memory.long_term import list_memories

client = TestClient(app)
audit = approval_manager.list_audit()
print(json.dumps({
    "conversations": len(list_conversations(limit=50, include_archived=True, include_deleted=True)),
    "memories": len(list_memories()),
    "pending": len(approval_manager.list_approvals("pending")),
    "blocked": sum(1 for row in audit if row["approval_state"] == "blocked"),
    "ran": sum(1 for row in audit if row["approval_state"] == "not_required"),
    "automations": len(task_scheduler.list()),
    "runs": len(task_scheduler.history()),
    "seeded_again": seed_demo_data(get_settings(), approval_manager, task_scheduler),
    "write_status": client.post("/api/memories", json={"category": "fact", "key": "k", "content": "c", "importance": 5}).status_code,
    "read_status": client.get("/api/approvals?state=pending").status_code,
    "ready": client.get("/ready").json(),
}))
"""


class DemoModeTests(unittest.TestCase):
    """Boot the app in demo mode in a separate process with its own throwaway database."""

    @classmethod
    def setUpClass(cls):
        cls.data_dir = tempfile.mkdtemp(prefix="nexus-demo-test-")
        env = {
            **os.environ,
            "NEXUS_DEMO_MODE": "true",
            "NEXUS_DATABASE_PATH": os.path.join(cls.data_dir, "demo.db"),
            "NEXUS_DATABASE_URL": "",
            "NEXUS_MEDIA_STORAGE_PATH": os.path.join(cls.data_dir, "media"),
            "NEXUS_MODEL_CATALOG_SYNC": "false",
            "NEXUS_PUBLIC_MODE": "false",
            "NEXUS_ACCESS_TOKEN": "",
            "NEXUS_AUTOMATION_ENABLED": "false",
            "NEXUS_MCP_SERVERS": "[]",
        }
        completed = subprocess.run(
            [sys.executable, "-c", PROBE], cwd=ROOT, env=env, capture_output=True, text=True, timeout=180,
        )
        if completed.returncode != 0:
            raise AssertionError(f"demo probe failed: {completed.stderr[-2000:]}")
        cls.result = json.loads(completed.stdout.strip().splitlines()[-1])

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.data_dir, ignore_errors=True)

    def test_empty_demo_database_is_seeded_with_sample_records(self):
        result = self.result
        self.assertEqual(result["conversations"], 3)
        self.assertEqual(result["memories"], 3)
        self.assertEqual(result["pending"], 2)
        self.assertEqual(result["blocked"], 1)
        self.assertGreaterEqual(result["ran"], 4)
        self.assertEqual(result["automations"], 2)
        self.assertEqual(result["runs"], 1)

    def test_seeding_runs_only_once(self):
        self.assertFalse(self.result["seeded_again"])

    def test_demo_stays_read_only(self):
        self.assertEqual(self.result["write_status"], 403)
        self.assertEqual(self.result["read_status"], 200)

    def test_readiness_does_not_depend_on_a_model_provider(self):
        ready = self.result["ready"]
        self.assertEqual(ready["status"], "ready")
        self.assertEqual(ready["checks"]["model"]["provider"], "demo")


class DemoSeedGuardTests(unittest.TestCase):
    def test_seeding_is_skipped_outside_demo_mode(self):
        from backend.app.demo import seed_demo_data

        class Settings:
            demo_mode = False

        self.assertFalse(seed_demo_data(Settings(), None, None))


if __name__ == "__main__":
    unittest.main()
