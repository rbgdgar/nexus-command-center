import unittest

import httpx

from backend.app.security.http_guard import (
    Limit,
    SlidingWindowLimiter,
    client_key,
    is_direct_loopback,
)
from backend.main import app, auth_failure_limiter, request_limiter, settings


class FakeClock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


class SlidingWindowLimiterTests(unittest.TestCase):
    def test_limits_then_recovers_after_window(self):
        clock = FakeClock()
        limiter = SlidingWindowLimiter(clock=clock)
        limit = Limit(2, 60)
        self.assertEqual(limiter.hit("a", limit), 0)
        self.assertEqual(limiter.hit("a", limit), 0)
        self.assertGreater(limiter.hit("a", limit), 0)
        self.assertEqual(limiter.hit("b", limit), 0)
        clock.now += 61
        self.assertEqual(limiter.hit("a", limit), 0)

    def test_key_table_is_bounded(self):
        limiter = SlidingWindowLimiter(max_keys=3)
        for key in "abcdef":
            limiter.hit(key, Limit(1, 60))
        self.assertEqual(len(limiter._events), 3)

    def test_client_key_uses_proxy_appended_address(self):
        headers = {"x-forwarded-for": "1.1.1.1, 203.0.113.9"}
        self.assertEqual(client_key(headers, "10.0.0.2"), "203.0.113.9")
        self.assertEqual(client_key({}, "10.0.0.2"), "10.0.0.2")

    def test_loopback_requires_unproxied_local_peer(self):
        self.assertTrue(is_direct_loopback({}, "127.0.0.1"))
        self.assertFalse(is_direct_loopback({"x-forwarded-for": "127.0.0.1"}, "127.0.0.1"))
        self.assertFalse(is_direct_loopback({}, "203.0.113.9"))


class AuthHardeningApiTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.original = {
            name: getattr(settings, name)
            for name in (
                "access_token", "demo_mode", "rate_limit_enabled", "rate_limit_per_minute",
                "rate_limit_expensive_per_minute", "auth_failure_limit",
                "allow_unauthenticated_remote",
            )
        }
        settings.demo_mode = False
        settings.allow_unauthenticated_remote = False
        request_limiter.reset()
        auth_failure_limiter.reset()

    async def asyncTearDown(self):
        for name, value in self.original.items():
            setattr(settings, name, value)
        request_limiter.reset()
        auth_failure_limiter.reset()

    def client(self, peer="127.0.0.1"):
        return httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app, client=(peer, 50000)),
            base_url="https://testserver",
        )

    async def test_missing_token_fails_closed_for_remote_clients(self):
        settings.access_token = None
        async with self.client("203.0.113.9") as remote:
            blocked = await remote.get("/api/tools")
            public = await remote.get("/api/config")
        async with self.client("127.0.0.1") as local:
            allowed = await local.get("/api/tools")
            proxied = await local.get("/api/tools", headers={"X-Forwarded-For": "198.51.100.1"})
        self.assertEqual(blocked.status_code, 503)
        self.assertEqual(public.status_code, 200)
        self.assertEqual(allowed.status_code, 200)
        self.assertEqual(proxied.status_code, 503)

    async def test_repeated_auth_failures_lock_out_the_client(self):
        settings.access_token = "correct-token"
        settings.auth_failure_limit = 3
        async with self.client("203.0.113.10") as remote:
            for _ in range(3):
                response = await remote.get("/api/tools", headers={"Authorization": "Bearer wrong"})
                self.assertEqual(response.status_code, 401)
            locked = await remote.get(
                "/api/tools", headers={"Authorization": "Bearer correct-token"}
            )
        async with self.client("203.0.113.11") as other:
            unaffected = await other.get(
                "/api/tools", headers={"Authorization": "Bearer correct-token"}
            )
        self.assertEqual(locked.status_code, 429)
        self.assertIn("Retry-After", locked.headers)
        self.assertEqual(unaffected.status_code, 200)

    async def test_non_ascii_token_is_rejected_without_error(self):
        settings.access_token = "correct-token"
        async with self.client() as local:
            response = await local.get(
                "/api/tools", headers={"Authorization": "Bearer töken".encode("latin-1")}
            )
        self.assertEqual(response.status_code, 401)

    async def test_expensive_routes_have_a_tighter_limit(self):
        settings.access_token = None
        settings.rate_limit_expensive_per_minute = 2
        async with self.client() as local:
            statuses = [
                (await local.post("/api/research/search", json={})).status_code
                for _ in range(3)
            ]
            cheap = await local.get("/api/tools")
        self.assertNotEqual(statuses[0], 429)
        self.assertEqual(statuses[-1], 429)
        self.assertEqual(cheap.status_code, 200)

    async def test_list_limits_are_bounded(self):
        settings.access_token = None
        async with self.client() as local:
            response = await local.get("/api/audit", params={"limit": 100000})
        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
