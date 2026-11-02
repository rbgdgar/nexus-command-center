import asyncio
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx

from backend.app.core.config import Settings
from backend.app.models.catalog import ModelRegistry
from backend.app.models.discovery import ModelDiscovery, parse_openai_models, parse_openrouter_models
from backend.app.models.openai_compatible import OpenAICompatibleModel
from backend.app.models.provider import ChatModelResponse
from backend.app.models.spend import BudgetExceededError, MeteredChatModel, SpendLedger, call_cost


OPENROUTER_PAYLOAD = {"data": [
    {"id": "openai/frontier-test", "name": "Frontier Test",
     "pricing": {"prompt": "0.000003", "completion": "0.000015"}, "context_length": 200000,
     "architecture": {"input_modalities": ["text", "image"], "output_modalities": ["text"]},
     "supported_parameters": ["tools", "temperature"]},
    {"id": "meta-llama/llama-test:free", "name": "Llama Test (free)",
     "pricing": {"prompt": "0", "completion": "0"},
     "architecture": {"input_modalities": ["text"], "output_modalities": ["text"]},
     "supported_parameters": ["temperature"]},
    {"id": "black-forest/image-only", "name": "Image only",
     "pricing": {"prompt": "0", "completion": "0"},
     "architecture": {"output_modalities": ["image"]}},
    {"id": "openrouter/auto", "name": "Auto", "pricing": {"prompt": "-1", "completion": "-1"}},
    {"name": "missing id"},
]}


class CatalogParsingTests(unittest.TestCase):
    def test_openrouter_parsing_prices_capabilities_and_filters(self):
        models = {item.model: item for item in parse_openrouter_models(OPENROUTER_PAYLOAD)}
        self.assertEqual(set(models), {"openai/frontier-test", "meta-llama/llama-test:free"})
        frontier = models["openai/frontier-test"]
        self.assertAlmostEqual(frontier.prompt_price, 3.0)
        self.assertAlmostEqual(frontier.completion_price, 15.0)
        self.assertTrue(frontier.frontier and frontier.vision and frontier.tools and not frontier.free)
        llama = models["meta-llama/llama-test:free"]
        self.assertTrue(llama.free)
        self.assertFalse(llama.tools or llama.frontier)

    def test_openai_models_listing(self):
        models = parse_openai_models({"data": [{"id": "b-model"}, {"id": "a-model"}, {"id": ""}, "x"]})
        self.assertEqual([item.model for item in models], ["a-model", "b-model"])
        self.assertTrue(all(item.free for item in models))


class DiscoveryAndRegistryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.db = Path(self.temp.name) / "catalog.db"
        self.discovery = ModelDiscovery(self.db)
        self.discovery.initialize()
        self.ledger = SpendLedger(self.db)
        self.ledger.initialize()

    def tearDown(self):
        self.temp.cleanup()

    def sync(self):
        response = httpx.Response(200, json=OPENROUTER_PAYLOAD, request=httpx.Request("GET", "https://x"))
        with patch("backend.app.models.discovery.httpx.get", return_value=response):
            return self.discovery.sync("openrouter", "https://openrouter.ai/api/v1/models", parse_openrouter_models)

    def registry(self, **overrides):
        values = {"openrouter_api_key": "k", "allow_paid_models": False, "paid_monthly_budget_usd": 1.0}
        values.update(overrides)
        return ModelRegistry(Settings(_env_file=None, **values), self.discovery, self.ledger)

    def test_sync_persists_and_failures_keep_last_catalog(self):
        self.assertTrue(self.sync()["synced"])
        reloaded = ModelDiscovery(self.db)
        reloaded.initialize()
        self.assertEqual(len(reloaded.models("openrouter")), 2)
        with patch("backend.app.models.discovery.httpx.get", side_effect=httpx.ConnectError("down")):
            result = self.discovery.sync("openrouter", "https://x", parse_openrouter_models)
        self.assertFalse(result["synced"])
        self.assertEqual(result["model_count"], 2)

    def test_synced_paid_models_respect_the_gate_and_are_metered(self):
        self.sync()
        gated = self.registry()
        catalog = {item["id"]: item for item in gated.public_catalog()["models"]}
        self.assertEqual(catalog["openrouter:meta-llama/llama-test:free"]["state"], "ready")
        self.assertEqual(catalog["openrouter:openai/frontier-test"]["state"], "blocked")
        with self.assertRaises(ValueError):
            gated.routed("openrouter", "openai/frontier-test")
        allowed = self.registry(allow_paid_models=True)
        client = allowed.routed("openrouter", "openai/frontier-test")
        self.assertIsInstance(client, MeteredChatModel)
        self.assertEqual(client.client.extra_payload, {"usage": {"include": True}})
        self.assertIsInstance(allowed.routed("openrouter", "meta-llama/llama-test:free"), OpenAICompatibleModel)


class FakeClient:
    provider_name = "openrouter"
    model = "openai/frontier-test"

    def __init__(self, usage):
        self.last_usage = usage
        self.calls = 0

    async def chat(self, messages, tools):
        self.calls += 1
        return ChatModelResponse(content="ok")

    async def chat_stream(self, messages, tools, on_delta):
        self.calls += 1
        await on_delta("ok")
        return ChatModelResponse(content="ok")


class BudgetTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.ledger = SpendLedger(Path(self.temp.name) / "spend.db")
        self.ledger.initialize()

    async def asyncTearDown(self):
        self.temp.cleanup()

    def test_cost_uses_reported_cost_or_prices(self):
        self.assertEqual(call_cost({"prompt_tokens": 1, "completion_tokens": 1, "cost": 0.5}, 3, 15)[2], 0.5)
        self.assertAlmostEqual(call_cost({"prompt_tokens": 1_000_000, "completion_tokens": 100_000}, 3, 15)[2], 4.5)
        self.assertEqual(call_cost(None, 3, 15), (0, 0, 0.0))

    async def test_calls_are_recorded_and_blocked_once_budget_is_spent(self):
        client = FakeClient({"prompt_tokens": 100_000, "completion_tokens": 20_000})
        metered = MeteredChatModel(client, self.ledger, budget_usd=0.5, prompt_price=3, completion_price=15)
        await metered.chat([], [])
        self.assertAlmostEqual(self.ledger.month_total(), 0.6)

        async def ignore(text):
            await asyncio.sleep(0)

        with self.assertRaises(BudgetExceededError):
            await metered.chat_stream([], [], ignore)
        self.assertEqual(client.calls, 1)
        self.assertEqual(self.ledger.month_breakdown()[0]["calls"], 1)


class UsageCaptureTests(unittest.IsolatedAsyncioTestCase):
    async def test_stream_requests_and_captures_usage(self):
        seen = {}

        def handler(request):
            seen["payload"] = json.loads(request.content)
            body = (
                'data: {"choices":[{"delta":{"content":"hi"}}]}\n\n'
                'data: {"choices":[],"usage":{"prompt_tokens":7,"completion_tokens":2,"cost":0.0001}}\n\n'
                "data: [DONE]\n\n"
            )
            return httpx.Response(200, content=body.encode())

        async def ignore(text):
            return None

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as http:
            model = OpenAICompatibleModel(
                "openrouter", "m", "https://openrouter.ai/api/v1", "k", client=http,
                extra_payload={"usage": {"include": True}}, stream_usage=True,
            )
            await model.chat_stream([{"role": "user", "content": "hi"}], [], ignore)
        self.assertEqual(seen["payload"]["stream_options"], {"include_usage": True})
        self.assertEqual(seen["payload"]["usage"], {"include": True})
        self.assertEqual(model.last_usage["completion_tokens"], 2)


class SpendApiTests(unittest.IsolatedAsyncioTestCase):
    async def test_spend_endpoint_reports_budget(self):
        from backend.main import app, request_limiter, settings
        original = settings.access_token
        settings.access_token = None
        request_limiter.reset()
        try:
            async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="https://t") as client:
                data = (await client.get("/api/usage/spend")).json()
        finally:
            settings.access_token = original
        self.assertEqual(data["budget_usd"], settings.paid_monthly_budget_usd)
        self.assertIn("remaining_usd", data)


if __name__ == "__main__":
    unittest.main()
