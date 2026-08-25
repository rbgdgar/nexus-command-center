import sqlite3
import tempfile
import unittest
from pathlib import Path

from backend.app.database import DatabaseConnection, database_connection


class _FakeConnection:
    def __init__(self):
        self.calls = []

    def execute(self, statement, parameters=()):
        self.calls.append((statement, parameters))
        return self


class DatabaseCompatibilityTests(unittest.TestCase):
    def test_explicit_path_uses_sqlite(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "portable.db"
            with database_connection(path) as connection:
                self.assertEqual(connection.dialect, "sqlite")
                connection.execute("CREATE TABLE items (id TEXT PRIMARY KEY)")
                connection.execute("INSERT INTO items (id) VALUES (?)", ("one",))
            raw = sqlite3.connect(path)
            try:
                self.assertEqual(raw.execute("SELECT id FROM items").fetchone()[0], "one")
            finally:
                raw.close()

    def test_postgres_sql_translation(self):
        raw = _FakeConnection()
        connection = DatabaseConnection(raw, "postgresql")
        connection.execute(
            "CREATE TABLE items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT)"
        )
        connection.execute("SELECT * FROM items WHERE name = ?", ("NEXUS",))
        self.assertIn("BIGSERIAL PRIMARY KEY", raw.calls[0][0])
        self.assertIn("name = %s", raw.calls[1][0])
