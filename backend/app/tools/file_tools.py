import fnmatch
import os
from pathlib import Path, PurePath

from backend.app.core.config import get_settings
from backend.app.security.sensitive_paths import (
    is_sensitive_relative_path,
    redact_secret_values,
    resolve_within,
)


MAX_READ_BYTES = 2_000_000
MAX_RESULTS = 500


def _project_root() -> Path:
    """The configured approved root (NEXUS_PROJECT_ROOT, default: working directory)."""
    return get_settings().project_root.resolve()


def _safe_path(path: str = ".") -> Path:
    """Resolve a path inside the approved root and reject sensitive targets."""
    target, _ = resolve_within(_project_root(), path or ".")
    return target


def _bounded(limit: int) -> int:
    return max(1, min(int(limit), MAX_RESULTS))


def list_files(path: str = ".", limit: int = 100) -> list:
    """List non-sensitive files and directories inside the project."""
    root = _project_root()
    target = _safe_path(path)

    if not target.exists():
        return [{"error": f"Path does not exist: {path}"}]

    if not target.is_dir():
        return [{"error": f"Path is not a directory: {path}"}]

    items = []
    for item in sorted(target.iterdir(), key=lambda x: (not x.is_dir(), x.name.lower())):
        relative = item.relative_to(root)
        if is_sensitive_relative_path(relative):
            continue
        items.append(
            {
                "name": item.name,
                "type": "directory" if item.is_dir() else "file",
                "path": str(relative),
            }
        )
        if len(items) >= _bounded(limit):
            break

    return items


def read_text_file(path: str, max_chars: int = 12000) -> dict:
    """Read a non-sensitive UTF-8 text file inside the project."""
    root = _project_root()
    target = _safe_path(path)

    if not target.exists():
        return {"error": f"File does not exist: {path}"}

    if not target.is_file():
        return {"error": f"Not a file: {path}"}

    if target.stat().st_size > MAX_READ_BYTES:
        return {"error": "File is larger than the 2 MB read limit."}

    try:
        content = target.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return {"error": "File is not a UTF-8 text file."}

    max_chars = max(1, min(int(max_chars), 100_000))
    truncated = len(content) > max_chars
    visible, redactions = redact_secret_values(content[:max_chars])

    return {
        "path": str(target.relative_to(root)),
        "content": visible,
        "truncated": truncated,
        "characters": len(content),
        "redactions": redactions,
    }


def find_files(pattern: str, path: str = ".", limit: int = 100) -> list:
    """Find non-sensitive project files by filename or relative-path glob."""
    root = _project_root()
    target = _safe_path(path)

    if not target.exists():
        return [{"error": f"Path does not exist: {path}"}]

    pattern = (pattern or "*").replace("\\", "/").removeprefix("**/")
    results = []
    for current, directories, files in os.walk(target):
        current_path = Path(current)
        directories[:] = sorted(
            name for name in directories
            if not is_sensitive_relative_path((current_path / name).relative_to(root))
        )
        for name in sorted(files):
            relative = (current_path / name).relative_to(root)
            if is_sensitive_relative_path(relative):
                continue
            posix = PurePath(relative).as_posix()
            if fnmatch.fnmatch(name, pattern) or fnmatch.fnmatch(posix, pattern):
                results.append(str(relative))
                if len(results) >= _bounded(limit):
                    return results

    return results
