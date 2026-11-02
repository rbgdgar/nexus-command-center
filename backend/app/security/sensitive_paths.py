"""Shared, dependency-free policy for files that tools must never expose.

Used by the backend file tools and project indexing. The outbound runner keeps a
standalone copy of these constants (it ships without the backend package); a
parity test keeps both definitions identical.
"""

from __future__ import annotations

import re
from pathlib import Path, PurePath


EXCLUDED_DIRS = frozenset({
    ".git", ".hg", ".svn", ".venv", "venv", "node_modules", "dist", "build",
    "coverage", "__pycache__", ".pytest_cache", ".mypy_cache", ".ruff_cache",
    ".vite", ".terraform", ".aws", ".azure", ".kube", ".ssh", ".gnupg",
    "data", "logs",
})
SECRET_NAMES = frozenset({
    ".env", "credentials", "credentials.json", ".npmrc", ".pypirc", ".netrc",
    ".git-credentials", "kubeconfig", "id_rsa", "id_dsa", "id_ecdsa",
    "id_ed25519", "terraform.tfstate", "terraform.tfstate.backup",
})
SECRET_SUFFIXES = frozenset({
    ".pem", ".key", ".p12", ".pfx", ".jks", ".keystore", ".kdbx", ".tfstate",
    ".db", ".sqlite", ".sqlite3", ".log",
})
ALLOWED_ENV_TEMPLATES = frozenset({".env.example", ".env.sample", ".env.template"})

_SECRET_VALUE_PATTERNS = (
    re.compile(r"sk-[A-Za-z0-9_-]{20,}"),
    re.compile(r"AIza[0-9A-Za-z_-]{30,}"),
    re.compile(r"gh[pousr]_[A-Za-z0-9]{30,}"),
    re.compile(r"github_pat_[A-Za-z0-9_]{30,}"),
    re.compile(r"gsk_[A-Za-z0-9]{30,}"),
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"xox[abprs]-[A-Za-z0-9-]{10,}"),
    re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----"),
)
REDACTED = "[REDACTED]"


def is_sensitive_name(name: str) -> bool:
    lowered = name.lower()
    if lowered in ALLOWED_ENV_TEMPLATES:
        return False
    if lowered in SECRET_NAMES or lowered.startswith(".env."):
        return True
    if lowered.startswith(("secrets.", "id_rsa", "id_ed25519")):
        return True
    return PurePath(lowered).suffix in SECRET_SUFFIXES


def is_sensitive_relative_path(relative: PurePath) -> bool:
    """Return True when any directory part or the file name is excluded."""
    parts = [part.lower() for part in relative.parts]
    if not parts:
        return False
    if any(part in EXCLUDED_DIRS for part in parts[:-1]):
        return True
    return parts[-1] in EXCLUDED_DIRS or is_sensitive_name(parts[-1])


def resolve_within(root: Path, requested: str | PurePath) -> tuple[Path, PurePath]:
    """Resolve ``requested`` below ``root`` (symlinks followed) or raise ValueError."""
    root = root.resolve()
    target = (root / requested).resolve()
    try:
        relative = target.relative_to(root)
    except ValueError as error:
        raise ValueError("Access outside the project directory is not allowed.") from error
    if is_sensitive_relative_path(relative):
        raise ValueError("Path is excluded by the NEXUS file safety policy.")
    return target, relative


def redact_secret_values(text: str) -> tuple[str, int]:
    """Replace well-known credential formats; return text and replacement count."""
    total = 0
    for pattern in _SECRET_VALUE_PATTERNS:
        text, count = pattern.subn(REDACTED, text)
        total += count
    return text, total
