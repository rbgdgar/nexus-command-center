import copy
import unittest

import httpx

from backend.app.agents.nexus import NexusAgent
from backend.app.models.gemini import GeminiModel
from backend.app.models.provider import ChatModelResponse, ChatToolCall


def sample_tool(query: str, limit: int = 5) -> dict:
    """Search a bounded test index."""
    return {"query": query, "limit": limit}


class FakeModel:
    provider_name = "fake"
    model = "fake-model"

    def __init__(self, responses):
        self.responses = list(responses)
        self.requests = []

    async def chat(self, messages, tools):
        self.requests.append((copy.deepcopy(messages), tools))
        return self.responses.pop(0)


class ModelProviderTests(unittest.IsolatedAsyncioTestCase):
    async def test_gemini_text_request(self):
        captured = []

        def handler(request):
            captured.append(request)
            return httpx.Response(200, json={
                "candidates": [{"content": {"parts": [{"text": "online"}]}}]
            })

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            model = GeminiModel("secret", model="gemini-test", client=client)
            response = await model.chat([
                {"role": "system", "content": "Be concise."},
                {"role": "user", "content": "Status?"},
            ], [sample_tool])

        self.assertEqual(response.content, "online")
        self.assertEqual(captured[0].headers["x-goog-api-key"], "secret")
        payload = __import__("json").loads(captured[0].content)
        self.assertEqual(payload["systemInstruction"]["parts"][0]["text"], "Be concise.")
        declaration = payload["tools"][0]["functionDeclarations"][0]
        self.assertEqual(declaration["name"], "sample_tool")
        self.assertEqual(declaration["parameters"]["required"], ["query"])

    async def test_gemini_function_call_and_result_mapping(self):
        payloads = []

        def handler(request):
            payloads.append(__import__("json").loads(request.content))
            return httpx.Response(200, json={
                "candidates": [{"content": {"parts": [{
                    "functionCall": {"name": "sample_tool", "args": {"query": "nexus"}}
                }]}}]
            })

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            model = GeminiModel("secret", client=client)
            response = await model.chat([
                {"role": "user", "content": "Search"},
                {"role": "assistant", "content": "", "tool_calls": [
                    {"name": "sample_tool", "arguments": {"query": "nexus"}}
                ]},
                {"role": "tool", "tool_name": "sample_tool", "content": "{'ok': True}"},
            ], [sample_tool])

        self.assertEqual(response.tool_calls[0].name, "sample_tool")
        function_response = payloads[0]["contents"][-1]["parts"][0]["functionResponse"]
        self.assertEqual(function_response["name"], "sample_tool")

    async def test_nexus_uses_normalized_provider_loop(self):
        model = FakeModel([
            ChatModelResponse(tool_calls=[ChatToolCall("missing_tool")]),
            ChatModelResponse(content="done"),
        ])
        agent = NexusAgent(model_client=model)
        result = await agent.run("test")

        self.assertEqual(result, "done")
        follow_up = model.requests[1][0]
        self.assertEqual(follow_up[-1]["role"], "tool")
        self.assertIn("not available", follow_up[-1]["content"])

    def test_gemini_requires_key(self):
        with self.assertRaises(ValueError):
            GeminiModel("")


if __name__ == "__main__":
    unittest.main()
