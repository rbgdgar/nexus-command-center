import json
import threading
import unittest
import urllib.error
import urllib.request

from backend.app.models.catalog import TOOLLESS_PROVIDERS
from backend.app.models.openai_compatible import OpenAICompatibleModel
from scripts.nexus_airllm_server import build_server


class FakeGenerator:
    def __init__(self):
        self.calls = []

    def __call__(self, messages, max_tokens):
        self.calls.append((messages, max_tokens))
        return f"echo: {messages[-1]['content']}", 5, 3


class AirLLMServerTests(unittest.IsolatedAsyncioTestCase):
    def start(self, token=None):
        self.generator = FakeGenerator()
        server = build_server("127.0.0.1", 0, "test/airllm-model", self.generator, token)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        return f"http://127.0.0.1:{server.server_address[1]}/v1"

    async def test_nexus_client_chats_and_streams_through_the_sidecar(self):
        base = self.start()
        model = OpenAICompatibleModel("airllm", "test/airllm-model", base, stream_usage=True)
        reply = await model.chat([{"role": "user", "content": "hello"}], [])
        self.assertEqual(reply.content, "echo: hello")
        self.assertEqual(model.last_usage["completion_tokens"], 3)
        parts = []

        async def collect(text):
            parts.append(text)

        streamed = await model.chat_stream([{"role": "user", "content": "again"}], [], collect)
        self.assertEqual(streamed.content, "echo: again")
        self.assertEqual(parts, ["echo: again"])

    def test_models_listing_and_input_validation(self):
        base = self.start()
        with urllib.request.urlopen(f"{base}/models") as response:
            listing = json.loads(response.read())
        self.assertEqual(listing["data"][0]["id"], "test/airllm-model")
        request = urllib.request.Request(
            f"{base}/chat/completions", data=json.dumps({"messages": [{"role": "tool", "content": "x"}],
                                                          "max_tokens": 999999}).encode(),
            headers={"Content-Type": "application/json"}, method="POST",
        )
        with self.assertRaises(urllib.error.HTTPError) as caught:
            urllib.request.urlopen(request)
        self.assertEqual(caught.exception.code, 400)
        request = urllib.request.Request(
            f"{base}/chat/completions",
            data=json.dumps({"messages": [{"role": "user", "content": "x"}], "max_tokens": 999999}).encode(),
            headers={"Content-Type": "application/json"}, method="POST",
        )
        urllib.request.urlopen(request).read()
        self.assertEqual(self.generator.calls[-1][1], 1024)

    def test_token_is_required_when_configured(self):
        base = self.start(token="sidecar-token")
        with self.assertRaises(urllib.error.HTTPError) as caught:
            urllib.request.urlopen(f"{base}/models")
        self.assertEqual(caught.exception.code, 401)
        request = urllib.request.Request(f"{base}/models", headers={"Authorization": "Bearer sidecar-token"})
        self.assertEqual(urllib.request.urlopen(request).status, 200)

    def test_non_loopback_bind_requires_a_token(self):
        with self.assertRaises(SystemExit):
            build_server("0.0.0.0", 0, "m", FakeGenerator(), None)

    def test_airllm_runs_without_tools(self):
        self.assertIn("airllm", TOOLLESS_PROVIDERS)
        self.assertIn("llama_cpp", TOOLLESS_PROVIDERS)


if __name__ == "__main__":
    unittest.main()
