import unittest

from backend.app.agents.specialists import list_specialist_agents
from backend.app.integrations.infrastructure import (
    AWSAdapter,
    AllowListedCommandRunner,
    KubernetesAdapter,
    TerraformAdapter,
)


class FakeRunner:
    def __init__(self): self.calls = []
    def run(self, executable, arguments, cwd=None):
        self.calls.append((executable, arguments, cwd))
        return {"available": True, "returncode": 0, "output": {}}


class InfrastructureTests(unittest.TestCase):
    def test_aws_and_kubernetes_use_allowlisted_argument_arrays(self):
        runner = FakeRunner()
        AWSAdapter(runner).caller_identity()
        KubernetesAdapter(runner).pods("default")
        self.assertEqual(runner.calls[0][:2], ("aws", ["sts", "get-caller-identity", "--output", "json"]))
        self.assertEqual(runner.calls[1][0], "kubectl")
        self.assertIn("default", runner.calls[1][1])

    def test_terraform_destroy_is_blocked(self):
        adapter = TerraformAdapter(FakeRunner())
        self.assertTrue(adapter.destroy()["blocked"])

    def test_runner_rejects_unknown_executable(self):
        with self.assertRaises(ValueError):
            AllowListedCommandRunner().run("powershell", ["anything"])

    def test_specialists_remain_under_nexus(self):
        agents = list_specialist_agents()
        self.assertEqual(len(agents), 5)
        self.assertTrue(all(agent["orchestrator"] == "NEXUS" for agent in agents))
        self.assertTrue(all(agent["status"] == "ready" for agent in agents))


if __name__ == "__main__":
    unittest.main()
