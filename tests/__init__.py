"""Test package setup: run every test against throwaway storage.

This runs before any test module imports the backend, so the real local
database (data/nexus.db), media folder, and any configured PostgreSQL URL are
never touched by the test suite.
"""

import atexit
import os
import shutil
import tempfile

_TEST_DATA_DIR = tempfile.mkdtemp(prefix="nexus-tests-")
os.environ["NEXUS_DATABASE_PATH"] = os.path.join(_TEST_DATA_DIR, "nexus-test.db")
os.environ["NEXUS_DATABASE_URL"] = ""
os.environ["NEXUS_MEDIA_STORAGE_PATH"] = os.path.join(_TEST_DATA_DIR, "media")
os.environ["NEXUS_MODEL_CATALOG_SYNC"] = "false"
os.environ["NEXUS_PUBLIC_MODE"] = "false"

atexit.register(shutil.rmtree, _TEST_DATA_DIR, ignore_errors=True)
