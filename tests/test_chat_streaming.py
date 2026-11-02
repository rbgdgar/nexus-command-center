import json
import unittest
from unittest.mock import patch

import httpx

from backend.app.memory.store import conversation_exists, delete_conversation, get_messages
from backend.app.models.gemini import GeminiModel
from backend.app.models.openai_compatible import OpenAICompatibleModel
from backend.app.models.provider import ChatModelResponse, ChatToolCall, stream_model_chat
from backend.app.models.router import FallbackChatModel
from backend.main import app, auth_failure_limiter, model_registry, request_limiter, settings


def sse_body(*payloads):
    return "".join(f"data: {item}\n\n" for item in payloads).encode()


class Collector:
    def __init__(self):
        self.parts = []

    async def __call__(self, text):
        self.parts.append(text)


class ProviderStreamingTests(unittest.IsolatedAsyncioTestCase):
    async def test_openai_compatible_streams_text_and_assembles_tool_calls(self):
        seen = {}

        def handler(request):
            seen["payload"] = json.loads(request.content)
            return httpx.Response(200, content=sse_body(
                json.dumps({"choices": [{"delta": {"content": "Hel"}}]}),
                json.dumps({"choices": [{"delta": {"content": "lo"}}]}),
                json.dumps({"choices": [{"delta": {"tool_calls": [
                    {"index": 0, "function": {"name": "list_files", "arguments": '{"pa'}}
                ]}}]}),
                json.dumps({"choices": [{"delta": {"tool_calls": [
                    {"index": 0, "function": {"arguments": 'th": "."}'}}
                ]}}]}),
                "[DONE]",
            ), headers={"content-type": "text/event-stream"})

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            model = OpenAICompatibleModel("groq", "m", "https://api.example/v1", "k", client=client)
            collector = Collector()
            response = await model.chat_stream([{"role": "user", "content": "hi"}], [], collector)
        self.assertTrue(seen["payload"]["stream"])
        self.assertEqual(collector.parts, ["Hel", "lo"])
        self.assertEqual(response.content, "Hello")
        self.assertEqual(response.tool_calls[0].name, "list_files")
        self.assertEqual(response.tool_calls[0].arguments, {"path": "."})

    async def test_gemini_streams_text_and_function_calls(self):
        def handler(request):
            self.assertIn(":streamGenerateContent", request.url.path)
            self.assertEqual(request.url.params["alt"], "sse")
            return httpx.Response(200, content=sse_body(
                json.dumps({"candidates": [{"content": {"parts": [{"text": "Hi "}]}}]}),
                json.dumps({"candidates": [{"content": {"parts": [
                    {"text": "there"}, {"functionCall": {"name": "get_git_status", "args": {}}}
                ]}}]}),
            ), headers={"content-type": "text/event-stream"})

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            model = GeminiModel("key", "gemini-test", client=client)
            collector = Collector()
            response = await model.chat_stream([{"role": "user", "content": "hi"}], [], collector)
        self.assertEqual(collector.parts, ["Hi ", "there"])
        self.assertEqual(response.content, "Hi there")
        self.assertEqual(response.tool_calls[0].name, "get_git_status")

    async def test_gemini_stream_without_candidates_raises(self):
        def handler(request):
            return httpx.Response(200, content=sse_body(
                json.dumps({"promptFeedback": {"blockReason": "SAFETY"}})
            ))

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            with self.assertRaisesRegex(RuntimeError, "SAFETY"):
                await GeminiModel("key", client=client).chat_stream([], [], Collector())

    async def test_non_streaming_provider_emits_one_delta(self):
        class Plain:
            async def chat(self, messages, tools):
                return ChatModelResponse(content="whole reply")

        collector = Collector()
        response = await stream_model_chat(Plain(), [], [], collector)
        self.assertEqual(collector.parts, ["whole reply"])
        self.assertEqual(response.content, "whole reply")


class FakeStreamingClient:
    def __init__(self, name, parts=(), fail_after=None, tool_calls=None):
        self.provider_name = name
        self.model = f"{name}-model"
        self.parts = list(parts)
        self.fail_after = fail_after
        self.tool_calls = tool_calls or []
        self.calls = 0

    async def chat(self, messages, tools):
        raise AssertionError("streaming path expected")

    async def chat_stream(self, messages, tools, on_delta):
        self.calls += 1
        for index, part in enumerate(self.parts):
            if self.fail_after is not None and index == self.fail_after:
                raise RuntimeError("provider dropped")
            await on_delta(part)
        if self.fail_after is not None and self.fail_after >= len(self.parts):
            raise RuntimeError("provider dropped")
        calls, self.tool_calls = self.tool_calls, []
        return ChatModelResponse(content="".join(self.parts), tool_calls=calls)


class FallbackStreamingTests(unittest.IsolatedAsyncioTestCase):
    async def test_falls_back_only_before_text_is_emitted(self):
        broken = FakeStreamingClient("first", ["x"], fail_after=0)
        healthy = FakeStreamingClient("second", ["ok"])
        router = FallbackChatModel([broken, healthy])
        collector = Collector()
        response = await router.chat_stream([], [], collector)
        self.assertEqual(response.content, "ok")
        self.assertEqual(router.active_provider, "second")

        partial = FakeStreamingClient("first", ["half", "rest"], fail_after=1)
        never = FakeStreamingClient("second", ["unused"])
        with self.assertRaises(RuntimeError):
            await FallbackChatModel([partial, never]).chat_stream([], [], Collector())
        self.assertEqual(never.calls, 0)


def parse_sse(text):
    events = []
    for frame in text.split("\n\n"):
        lines = frame.splitlines()
        name = next((line[7:] for line in lines if line.startswith("event: ")), None)
        data = next((line[6:] for line in lines if line.startswith("data: ")), None)
        if name and data:
            events.append((name, json.loads(data)))
    return events


class ChatStreamApiTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.original_token = settings.access_token
        settings.access_token = None
        request_limiter.reset()
        auth_failure_limiter.reset()
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="https://testserver"
        )
        self.conversations = []

    async def asyncTearDown(self):
        await self.client.aclose()
        settings.access_token = self.original_token
        for conversation_id in self.conversations:
            delete_conversation(conversation_id)

    async def stream(self, fake, message="hello"):
        with patch.object(model_registry, "routed", return_value=fake):
            response = await self.client.post("/api/chat/stream", json={"message": message})
        events = parse_sse(response.text)
        start = next((data for name, data in events if name == "start"), None)
        if start:
            self.conversations.append(start["conversation_id"])
        return response, events

    async def test_streams_deltas_tool_states_and_persists_reply(self):
        fake = FakeStreamingClient(
            "fake", ["Final ", "answer"],
            tool_calls=[ChatToolCall(name="get_git_branch", arguments={})],
        )
        response, events = await self.stream(fake)
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.headers["content-type"].startswith("text/event-stream"))
        names = [name for name, _ in events]
        self.assertEqual(names[0], "start")
        self.assertIn("tool", names)
        self.assertEqual(names[-1], "done")
        deltas = "".join(data["text"] for name, data in events if name == "delta")
        self.assertIn("Final answer", deltas)
        tool = next(data for name, data in events if name == "tool")
        self.assertEqual(tool["name"], "get_git_branch")
        self.assertNotIn("result", tool)
        done = events[-1][1]
        self.assertEqual(done["response"], "Final answer")
        stored = get_messages(done["conversation_id"], limit=10)
        self.assertEqual([item["role"] for item in stored], ["user", "assistant"])

    async def test_failure_emits_safe_error_and_persists_nothing(self):
        fake = FakeStreamingClient("fake", ["boom"], fail_after=0)
        _, events = await self.stream(fake)
        self.assertEqual(events[-1][0], "error")
        self.assertNotIn("provider dropped", json.dumps(events))
        start = events[0][1]
        self.assertEqual(get_messages(start["conversation_id"], limit=10), [])
        self.assertFalse(conversation_exists(start["conversation_id"]))

    async def test_oversized_messages_are_rejected(self):
        response = await self.client.post("/api/chat/stream", json={"message": "x" * 20001})
        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
