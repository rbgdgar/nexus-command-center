"""Anonymous guest sessions and daily quotas for the public chat service."""

from __future__ import annotations

import hashlib
import hmac
import re
import secrets
import uuid
from datetime import datetime, timezone

from backend.app.core.logging import log_event
from backend.app.database import database_connection


GUEST_TOKEN_PATTERN = re.compile(r"^g_([0-9a-f]{32})\.([0-9a-f]{64})$")


class GuestSessions:
    """Issues and verifies HMAC-signed guest tokens (no server-side session state)."""

    def __init__(self, secret: str | None):
        if not secret:
            secret = secrets.token_hex(32)
            log_event("public_session_secret_ephemeral")
        self._key = secret.encode("utf-8")

    def _signature(self, guest_id: str) -> str:
        return hmac.new(self._key, guest_id.encode(), hashlib.sha256).hexdigest()

    def ip_subject(self, ip: str) -> str:
        """Keyed hash of a client IP so quota rows never store raw addresses."""
        return hmac.new(self._key, f"ip:{ip}".encode(), hashlib.sha256).hexdigest()[:32]

    def issue(self) -> tuple[str, str]:
        guest_id = uuid.uuid4().hex
        return guest_id, f"g_{guest_id}.{self._signature(guest_id)}"

    def verify(self, token: str | None) -> str | None:
        match = GUEST_TOKEN_PATTERN.fullmatch(token or "")
        if not match:
            return None
        guest_id, signature = match.groups()
        if not hmac.compare_digest(signature, self._signature(guest_id)):
            return None
        return guest_id


def today() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


class DailyQuota:
    """Per-day counters keyed by subject (guest, IP, paid-model use)."""

    def __init__(self, database_path=None, database_url=None):
        self.database_path = database_path
        self.database_url = database_url

    def _connection(self):
        return database_connection(self.database_path, self.database_url)

    def initialize(self):
        with self._connection() as connection:
            connection.execute(
                """CREATE TABLE IF NOT EXISTS public_quota (
                    day TEXT NOT NULL, subject TEXT NOT NULL, count INTEGER NOT NULL,
                    PRIMARY KEY (day, subject)
                )"""
            )

    def used(self, subject: str, day: str | None = None) -> int:
        with self._connection() as connection:
            row = connection.execute(
                "SELECT count FROM public_quota WHERE day = ? AND subject = ?",
                (day or today(), subject),
            ).fetchone()
        return int(row["count"]) if row else 0

    def consume(self, subjects: dict[str, int], day: str | None = None) -> str | None:
        """Atomically check every subject against its limit and count one use.

        Returns the first subject that is over its limit (nothing is counted then),
        or None when the use was recorded for all subjects.
        """
        day = day or today()
        with self._connection() as connection:
            for subject, limit in subjects.items():
                row = connection.execute(
                    "SELECT count FROM public_quota WHERE day = ? AND subject = ?",
                    (day, subject),
                ).fetchone()
                if row and int(row["count"]) >= limit:
                    return subject
            for subject in subjects:
                connection.execute(
                    """INSERT INTO public_quota (day, subject, count) VALUES (?, ?, 1)
                    ON CONFLICT (day, subject) DO UPDATE SET count = public_quota.count + 1""",
                    (day, subject),
                )
        return None

    def prune(self, keep_days: int = 7) -> int:
        cutoff = datetime.now(timezone.utc).toordinal() - keep_days
        cutoff_day = datetime.fromordinal(cutoff).strftime("%Y-%m-%d")
        with self._connection() as connection:
            cursor = connection.execute("DELETE FROM public_quota WHERE day < ?", (cutoff_day,))
        return cursor.rowcount
