import itertools
import json
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import httpx

from backend.app.memory.store import (
    _connection,
    create_conversation,
    get_conversation,
    purge_inactive_guest_conversations,
)
from backend.app.models.provider import ChatModelResponse
from backend.app.models.router import FallbackChatModel
from backend.app.models.spend import BudgetExceededError
from backend.app.public.guest import GuestSessions
from backend.main import app, auth_failure_limiter, request_limiter, settings

_ips = itertools.count(1)


class RecordingClient:
    provider_name = "fake"
    model = "fake-free"

    def __init__(self, text="hello guest"):
        self.text = text
        self.calls = []

    async def chat(self, messages, tools):
        raise AssertionError("streaming expected")

    async def chat_stream(self, messages, tools, on_delta):
        self.calls.append((messages, tools))
        await on_delta(self.text)
        return ChatModelResponse(content=self.text)


class GuestTokenTests(unittest.TestCase):
    def test_tokens_verify_and_reject_tampering(self):
        sessions = GuestSessions("secret-one")
        guest_id, token = sessions.issue()
        self.assertEqual(sessions.verify(token), guest_id)
        self.assertIsNone(sessions.verify(token[:-1] + ("0" if token[-1] != "0" else "1")))
        self.assertIsNone(GuestSessions("secret-two").verify(token))
        self.assertIsNone(sessions.verify("not-a-token"))
        self.assertIsNone(sessions.verify(None))

    def test_ip_subjects_are_keyed_hashes(self):
        sessions = GuestSessions("secret-one")
        subject = sessions.ip_subject("203.0.113.7")
        self.assertNotIn("203.0.113.7", subject)
        self.assertEqual(subject, sessions.ip_subject("203.0.113.7"))
        self.assertNotEqual(subject, GuestSessions("secret-two").ip_subject("203.0.113.7"))


class GuestPurgeTests(unittest.TestCase):
    def test_only_idle_guest_conversations_are_purged(self):
        old_guest = create_conversation("old guest", owner_id="a" * 32)
        new_guest = create_conversation("new guest", owner_id="b" * 32)
        operator = create_conversation("operator")
        stale = (datetime.now(timezone.utc) - timedelta(days=40)).isoformat()
        with _connection() as connection:
            connection.execute(
                "UPDATE conversations SET updated_at = ? WHERE id IN (?, ?)", (stale, old_guest, operator)
            )
        self.assertGreaterEqual(purge_inactive_guest_conversations(30), 1)
        self.assertIsNone(get_conversation(old_guest))
        self.assertIsNotNone(get_conversation(new_guest))
        self.assertIsNotNone(get_conversation(operator))


class PaidFallbackTests(unittest.IsolatedAsyncioTestCase):
    async def test_spent_pool_falls_back_to_free_model(self):
        class SpentPool:
            provider_name = "openrouter"
            model = "frontier"

            async def chat_stream(self, messages, tools, on_delta):
                raise BudgetExceededError("pool spent")

        free = RecordingClient("free answer")
        router = FallbackChatModel([SpentPool(), free])

        async def ignore(text):
            return None

        response = await router.chat_stream([], [], ignore)
        self.assertEqual(response.content, "free answer")
        self.assertEqual(router.active_model, "fake-free")


class PublicModeApiTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.saved = {
            name: getattr(settings, name)
            for name in (
                "public_mode", "access_token", "public_guest_daily_messages",
                "public_ip_daily_sessions", "public_guest_daily_paid_messages",
                "public_max_message_chars",
            )
        }
        settings.public_mode = True
        settings.access_token = "owner-token"
        request_limiter.reset()
        auth_failure_limiter.reset()
        self.client = self.client_for(f"198.51.100.{next(_ips)}")

    async def asyncTearDown(self):
        await self.client.aclose()
        for name, value in self.saved.items():
            setattr(settings, name, value)
        request_limiter.reset()

    @staticmethod
    def client_for(ip):
        return httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app, client=(ip, 40000)),
            base_url="https://testserver",
        )

    async def guest(self):
        response = await self.client.post("/api/public/session")
        self.assertEqual(response.status_code, 201)
        return {"X-NEXUS-Guest": response.json()["guest_token"]}

    async def chat(self, headers, uses_pool=False, message="hi", conversation_id=None):
        fake = RecordingClient()
        with patch("backend.main.public_model_client", return_value=(fake, uses_pool)):
            response = await self.client.post(
                "/api/chat/stream", headers=headers,
                json={"message": message, "conversation_id": conversation_id},
            )
        return response, fake

    @staticmethod
    def done_event(response):
        for frame in response.text.split("\n\n"):
            if frame.startswith("event: done"):
                return json.loads(frame.split("data: ", 1)[1])
        return None

    async def test_operator_routes_are_unreachable_even_with_the_owner_token(self):
        owner = {"Authorization": "Bearer owner-token"}
        for method, path in (
            ("GET", "/api/tools"), ("GET", "/api/memories"), ("GET", "/api/approvals"),
            ("POST", "/api/runner/jobs"), ("POST", "/api/chat"), ("GET", "/api/audit"),
            ("GET", "/api/usage/spend"), ("POST", "/api/contacts"),
        ):
            with self.subTest(path=path):
                response = await self.client.request(method, path, headers=owner, json={})
                self.assertEqual(response.status_code, 404)
        config = (await self.client.get("/api/config")).json()
        self.assertTrue(config["public_mode"])
        self.assertFalse(config["authentication_required"])

    async def test_chat_requires_a_guest_and_runs_without_tools_or_memory(self):
        response, _ = await self.chat({})
        self.assertEqual(response.status_code, 401)
        headers = await self.guest()
        response, fake = await self.chat(headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.done_event(response)["response"], "hello guest")
        messages, tools = fake.calls[0]
        self.assertEqual(tools, [])
        system_text = " ".join(m["content"] for m in messages if m["role"] == "system")
        self.assertIn("no tools", system_text)
        self.assertNotIn("long-term memories", system_text)

    async def test_guests_only_see_their_own_conversations(self):
        alice, bob = await self.guest(), await self.guest()
        response, _ = await self.chat(alice, message="alice secret")
        conversation_id = self.done_event(response)["conversation_id"]
        self.assertEqual((await self.client.get(f"/api/conversations/{conversation_id}", headers=alice)).status_code, 200)
        self.assertEqual((await self.client.get(f"/api/conversations/{conversation_id}", headers=bob)).status_code, 404)
        self.assertEqual((await self.client.delete(f"/api/conversations/{conversation_id}", headers=bob)).status_code, 404)
        hijack, _ = await self.chat(bob, conversation_id=conversation_id)
        self.assertEqual(hijack.status_code, 404)
        bob_list = (await self.client.get("/api/conversations", headers=bob)).json()["conversations"]
        self.assertNotIn(conversation_id, [item["id"] for item in bob_list])
        alice_list = (await self.client.get("/api/conversations", headers=alice)).json()["conversations"]
        self.assertIn(conversation_id, [item["id"] for item in alice_list])

    async def test_daily_and_frontier_quotas(self):
        settings.public_guest_daily_messages = 2
        settings.public_guest_daily_paid_messages = 1
        headers = await self.guest()
        first, _ = await self.chat(headers, uses_pool=True)
        self.assertEqual(first.status_code, 200)
        paid_again, _ = await self.chat(headers, uses_pool=True)
        self.assertEqual(paid_again.status_code, 429)
        self.assertIn("frontier", paid_again.json()["detail"])
        free, _ = await self.chat(headers)
        self.assertEqual(free.status_code, 200)
        over, _ = await self.chat(headers)
        self.assertEqual(over.status_code, 429)
        usage = (await self.client.get("/api/public/usage", headers=headers)).json()
        self.assertEqual(usage["messages_used"], 2)

    async def test_message_length_and_session_creation_limits(self):
        settings.public_max_message_chars = 10
        headers = await self.guest()
        too_long, _ = await self.chat(headers, message="x" * 11)
        self.assertEqual(too_long.status_code, 413)
        settings.public_ip_daily_sessions = 1
        async with self.client_for(f"198.51.100.{next(_ips)}") as fresh:
            self.assertEqual((await fresh.post("/api/public/session")).status_code, 201)
            self.assertEqual((await fresh.post("/api/public/session")).status_code, 429)

    async def test_forged_guest_tokens_are_rejected(self):
        _, token = GuestSessions("someone-elses-secret").issue()
        response, _ = await self.chat({"X-NEXUS-Guest": token})
        self.assertEqual(response.status_code, 401)


if __name__ == "__main__":
    unittest.main()
