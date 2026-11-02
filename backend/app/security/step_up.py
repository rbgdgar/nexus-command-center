"""Second-factor passphrase required before approving high-impact actions."""

from __future__ import annotations

import hashlib
import secrets

from backend.app.security.safety import RiskLevel, ToolDefinition


STEP_UP_CATEGORIES = frozenset({"runner", "messaging", "terraform"})
STEP_UP_HEADER = "X-NEXUS-Approval"
MIN_PASSPHRASE_LENGTH = 12


def requires_step_up(definition: ToolDefinition | None) -> bool:
    """Privileged tools and tools that act on the machine or the outside world."""
    if definition is None:
        return True
    return (
        definition.risk_level == RiskLevel.PRIVILEGED
        or definition.category in STEP_UP_CATEGORIES
    )


def _digest(value: str) -> bytes:
    return hashlib.sha256(value.encode("utf-8")).digest()


class StepUpVerifier:
    """Checks the approval passphrase.

    Enforcement is mandatory whenever the API is token-protected (remote use);
    a missing or weak passphrase then refuses step-up approvals rather than
    silently allowing them. Local token-less use enforces it only if configured.
    """

    def __init__(self, settings):
        self.settings = settings

    def _passphrase(self) -> str | None:
        value = self.settings.approval_passphrase
        if value is None:
            return None
        return value.get_secret_value() if hasattr(value, "get_secret_value") else str(value)

    def problem(self) -> str | None:
        passphrase = self._passphrase()
        if not passphrase:
            return "Set NEXUS_APPROVAL_PASSPHRASE to approve runner, messaging, and Terraform actions"
        if len(passphrase) < MIN_PASSPHRASE_LENGTH:
            return f"NEXUS_APPROVAL_PASSPHRASE must be at least {MIN_PASSPHRASE_LENGTH} characters"
        token = self.settings.access_token
        if token and secrets.compare_digest(_digest(passphrase), _digest(token)):
            return "NEXUS_APPROVAL_PASSPHRASE must differ from NEXUS_ACCESS_TOKEN"
        return None

    @property
    def enforced(self) -> bool:
        return bool(self.settings.access_token) or self._passphrase() is not None

    def status(self) -> dict:
        problem = self.problem() if self.enforced else None
        return {
            "enforced": self.enforced,
            "ready": self.enforced and problem is None,
            "problem": problem,
            "header": STEP_UP_HEADER,
        }

    def verify(self, supplied: str | None) -> bool:
        passphrase = self._passphrase()
        if not passphrase or not supplied:
            return False
        return secrets.compare_digest(_digest(supplied), _digest(passphrase))
