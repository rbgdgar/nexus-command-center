import json
import unittest

import httpx

from backend.app.integrations.github import GitHubProvider
from backend.app.integrations.mcp import MCPAdapter, MCPServerConfig


class IntegrationTests(unittest.TestCase):
    def test_mcp_registration_and_status(self):
        adapter = MCPAdapter()
        adapter.load_json(json.dumps([
            {"name": "github", "transport": "http", "endpoint": "http://localhost:9000"}
        ]))
        status = adapter.status()
        self.assertEqual(status[0]["name"], "github")
        self.assertEqual(status[0]["status"], "configured")
        with self.assertRaises(ValueError):
            adapter.register(MCPServerConfig("bad", "shell", "command"))

    def test_github_read_only_resources(self):
        requests = []

        def handler(request):
            requests.append(request)
            return httpx.Response(200, json={"ok": True})

        client = httpx.Client(transport=httpx.MockTransport(handler))
        provider = GitHubProvider(token="test-token", client=client)
        self.assertEqual(provider.repository("openai/codex"), {"ok": True})
        self.assertTrue(requests[0].url.path.endswith("/repos/openai/codex"))
        self.assertEqual(requests[0].headers["authorization"], "Bearer test-token")
        self.assertEqual(provider.status("openai/codex")["mode"], "read-only")

    def test_repository_validation(self):
        provider = GitHubProvider(client=httpx.Client(transport=httpx.MockTransport(lambda _: httpx.Response(200))))
        with self.assertRaises(ValueError):
            provider.repository("invalid")


if __name__ == "__main__":
    unittest.main()
