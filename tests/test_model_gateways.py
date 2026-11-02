import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx

from backend.app.core.config import Settings
from backend.app.models.catalog import ModelRegistry
from backend.app.models.discovery import ModelDiscovery, is_allowed_model_endpoint, parse_openai_models
from backend.app.models.openai_compatible import OpenAICompatibleModel


class GatewayTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.discovery = ModelDiscovery(Path(self.temp.name) / "gateways.db")
        self.discovery.initialize()

    def tearDown(self):
        self.temp.cleanup()

    def settings(self, **values):
        return Settings(_env_file=None, **values)

    def sync(self, gateway, ids):
        response = httpx.Response(
            200, json={"data": [{"id": item} for item in ids]},
            request=httpx.Request("GET", "http://localhost/v1/models"),
        )
        with patch("backend.app.models.discovery.httpx.get", return_value=response):
            self.discovery.sync(gateway, "http://localhost:20128/v1/models", parse_openai_models)

    def test_unconfigured_gateways_add_nothing(self):
        registry = ModelRegistry(self.settings(), self.discovery)
        providers = {item["provider"] for item in registry.public_catalog()["models"]}
        self.assertFalse({"omniroute", "freellm"} & providers)

    def test_synced_gateway_models_are_ready_and_routable(self):
        self.sync("omniroute", ["claude-sonnet-x", "gpt-x"])
        registry = ModelRegistry(self.settings(
            omniroute_base_url="http://localhost:20128/v1", omniroute_api_key="local-key",
        ), self.discovery)
        models = {item["id"]: item for item in registry.public_catalog()["models"]}
        self.assertEqual(models["omniroute:gpt-x"]["state"], "ready")
        client = registry.routed("omniroute", "gpt-x")
        self.assertIsInstance(client, OpenAICompatibleModel)
        self.assertEqual(client.base_url, "http://localhost:20128/v1")
        self.assertEqual(client.api_key, "local-key")
        self.assertEqual(registry.routed("omniroute").model, "claude-sonnet-x")

    def test_default_model_works_before_first_sync(self):
        registry = ModelRegistry(self.settings(
            freellm_base_url="http://127.0.0.1:3001/v1", freellm_default_model="auto",
        ), self.discovery)
        self.assertEqual(registry.routed("freellm").model, "auto")

    def test_paid_gateway_tier_respects_the_paid_gate(self):
        self.sync("freellm", ["m"])
        registry = ModelRegistry(self.settings(
            freellm_base_url="http://localhost:3001/v1", freellm_cost_tier="paid",
        ), self.discovery)
        with self.assertRaises(ValueError):
            registry.routed("freellm", "m")

    def test_endpoint_rule_rejects_remote_plain_http(self):
        self.assertTrue(is_allowed_model_endpoint("http://localhost:20128/v1"))
        self.assertTrue(is_allowed_model_endpoint("https://gateway.example/v1"))
        self.assertFalse(is_allowed_model_endpoint("http://192.168.1.20:3001/v1"))
        self.assertFalse(is_allowed_model_endpoint("file:///etc/passwd"))

    def test_catalog_sources_skip_disallowed_gateway_urls(self):
        import backend.main as main
        original = (main.settings.omniroute_base_url, main.settings.freellm_base_url)
        main.settings.omniroute_base_url = "http://localhost:20128/v1"
        main.settings.freellm_base_url = "http://10.0.0.5:3001/v1"
        try:
            providers = [source["provider"] for source in main.catalog_sources()]
        finally:
            main.settings.omniroute_base_url, main.settings.freellm_base_url = original
        self.assertIn("omniroute", providers)
        self.assertNotIn("freellm", providers)


if __name__ == "__main__":
    unittest.main()
