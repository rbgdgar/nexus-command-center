"""Request-level guards: client identity, loopback detection, and rate limits."""

from __future__ import annotations

import threading
import time
from collections import OrderedDict, deque
from dataclasses import dataclass


LOOPBACK_HOSTS = frozenset({"127.0.0.1", "::1", "localhost"})
EXPENSIVE_PREFIXES = (
    "/api/chat",
    "/api/media/understand",
    "/api/media/images",
    "/api/media/videos",
    "/api/research/",
    "/api/agents/",
    "/api/orchestration/plans",
    "/api/voice/transcribe",
    "/api/provider-connections/",
)


def client_key(headers, peer_host: str | None) -> str:
    """Identify a client for rate limiting.

    Behind a reverse proxy the proxy appends the address it saw to
    X-Forwarded-For, so the right-most entry is the one a caller cannot forge.
    """
    forwarded = headers.get("x-forwarded-for", "")
    entries = [entry.strip() for entry in forwarded.split(",") if entry.strip()]
    if entries:
        return entries[-1]
    return peer_host or "unknown"


def is_direct_loopback(headers, peer_host: str | None) -> bool:
    """True only for un-proxied requests from this machine."""
    if headers.get("x-forwarded-for") or headers.get("forwarded"):
        return False
    return (peer_host or "") in LOOPBACK_HOSTS


@dataclass(frozen=True)
class Limit:
    requests: int
    window_seconds: float


class SlidingWindowLimiter:
    """Thread-safe in-memory sliding-window limiter with a bounded key table."""

    def __init__(self, max_keys: int = 10_000, clock=time.monotonic):
        self.max_keys = max_keys
        self.clock = clock
        self._events: OrderedDict[str, deque] = OrderedDict()
        self._lock = threading.Lock()

    def _window(self, key: str, limit: Limit, now: float) -> deque:
        events = self._events.get(key)
        if events is None:
            events = deque()
            self._events[key] = events
            while len(self._events) > self.max_keys:
                self._events.popitem(last=False)
        else:
            self._events.move_to_end(key)
        cutoff = now - limit.window_seconds
        while events and events[0] <= cutoff:
            events.popleft()
        return events

    def _wait(self, events: deque, limit: Limit, now: float) -> int:
        return max(1, int(events[0] + limit.window_seconds - now) + 1)

    def retry_after(self, key: str, limit: Limit) -> int:
        """Seconds until ``key`` may proceed (0 when currently allowed); no recording."""
        with self._lock:
            now = self.clock()
            events = self._window(key, limit, now)
            return 0 if len(events) < limit.requests else self._wait(events, limit, now)

    def hit(self, key: str, limit: Limit) -> int:
        """Record an event; return 0 if allowed, otherwise seconds to wait."""
        with self._lock:
            now = self.clock()
            events = self._window(key, limit, now)
            if len(events) >= limit.requests:
                return self._wait(events, limit, now)
            events.append(now)
            return 0

    def reset(self):
        with self._lock:
            self._events.clear()
