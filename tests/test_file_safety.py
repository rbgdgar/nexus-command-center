import os
import tempfile
import unittest
from pathlib import Path, PurePath
from unittest.mock import patch

import scripts.nexus_runner as runner_module
from backend.app.security import sensitive_paths
from backend.app.security.sensitive_paths import (
    is_sensitive_relative_path,
    redact_secret_values,
)
from backend.app.tools import file_tools


SYNTHETIC_KEY = "sk-" + "a1B2c3D4e5F6g7H8i9J0k1L2m3N4"


class SensitivePathPolicyTests(unittest.TestCase):
    def test_secret_and_generated_paths_are_sensitive(self):
        for value in (
            ".env", ".env.deployment", ".ENV.local", "config/.env",
            ".git/config", "frontend/node_modules/x/index.js", ".venv/pyvenv.cfg",
            "data/nexus.db", "logs/app.log", "keys/server.pem", "id_rsa",
            "deploy/terraform.tfstate", "secrets.yaml", "home/.ssh/known_hosts",
            "credentials.json", "data",
        ):
            with self.subTest(value=value):
                self.assertTrue(is_sensitive_relative_path(PurePath(value)))

    def test_ordinary_project_files_are_allowed(self):
        for value in (".env.example", "README.md", "backend/main.py", "docs/data.md"):
            with self.subTest(value=value):
                self.assertFalse(is_sensitive_relative_path(PurePath(value)))

    def test_known_credential_formats_are_redacted(self):
        text, count = redact_secret_values(f"key={SYNTHETIC_KEY}\nplain=value")
        self.assertEqual(count, 1)
        self.assertNotIn(SYNTHETIC_KEY, text)
        self.assertIn("plain=value", text)

    def test_runner_copy_matches_backend_policy(self):
        self.assertEqual(runner_module.EXCLUDED_PARTS, sensitive_paths.EXCLUDED_DIRS)
        self.assertEqual(runner_module.SECRET_NAMES, sensitive_paths.SECRET_NAMES)
        self.assertEqual(runner_module.SECRET_SUFFIXES, sensitive_paths.SECRET_SUFFIXES)
        self.assertEqual(
            runner_module.ALLOWED_ENV_TEMPLATES, sensitive_paths.ALLOWED_ENV_TEMPLATES
        )


class FileToolSafetyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name).resolve()
        (self.root / ".env").write_text("NEXUS_ACCESS_TOKEN=synthetic\n", encoding="utf-8")
        (self.root / ".env.deployment").write_text("X=1\n", encoding="utf-8")
        (self.root / ".env.example").write_text("NEXUS_ACCESS_TOKEN=\n", encoding="utf-8")
        (self.root / "notes.md").write_text(f"token {SYNTHETIC_KEY}\n", encoding="utf-8")
        (self.root / ".git").mkdir()
        (self.root / ".git" / "config").write_text("[core]\n", encoding="utf-8")
        (self.root / "src").mkdir()
        (self.root / "src" / "app.py").write_text("print('hi')\n", encoding="utf-8")
        (self.root / "logs").mkdir()
        (self.root / "logs" / "app.py").write_text("x = 1\n", encoding="utf-8")
        patcher = patch.object(file_tools, "_project_root", return_value=self.root)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.addCleanup(self.temp.cleanup)

    def test_read_rejects_secret_and_vcs_paths(self):
        for value in (".env", ".env.deployment", ".git/config", "logs/app.py", "src/../.env"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                file_tools.read_text_file(value)

    def test_read_rejects_escape(self):
        with self.assertRaises(ValueError):
            file_tools.read_text_file("../outside.txt")

    def test_read_redacts_credentials_in_allowed_files(self):
        result = file_tools.read_text_file("notes.md")
        self.assertNotIn(SYNTHETIC_KEY, result["content"])
        self.assertEqual(result["redactions"], 1)
        self.assertIn(".env.example", [item["name"] for item in file_tools.list_files()])

    def test_listing_and_search_hide_sensitive_entries(self):
        names = {item["name"] for item in file_tools.list_files()}
        self.assertNotIn(".env", names)
        self.assertNotIn(".env.deployment", names)
        self.assertNotIn(".git", names)
        self.assertNotIn("logs", names)
        found = file_tools.find_files("*.py")
        self.assertEqual(found, [str(PurePath("src/app.py"))])
        self.assertEqual(file_tools.find_files(".env*"), [".env.example"])

    @unittest.skipIf(os.name == "nt", "symlink creation needs elevated rights on Windows")
    def test_symlink_to_secret_is_rejected(self):
        (self.root / "innocent.txt").symlink_to(self.root / ".env")
        with self.assertRaises(ValueError):
            file_tools.read_text_file("innocent.txt")


if __name__ == "__main__":
    unittest.main()
