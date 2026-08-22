import json
from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class MCPServerConfig:
    name: str
    transport: str
    endpoint: str
    enabled: bool = True


class MCPAdapter:
    """Configuration/status adapter. Transport clients can be added independently."""

    def __init__(self):
        self._servers: dict[str, MCPServerConfig] = {}

    def register(self, config: MCPServerConfig):
        if config.transport not in {"stdio", "http", "sse"}:
            raise ValueError("Unsupported MCP transport")
        if not config.name or not config.endpoint:
            raise ValueError("MCP server name and endpoint are required")
        self._servers[config.name] = config

    def load_json(self, value: str):
        for item in json.loads(value or "[]"):
            self.register(MCPServerConfig(**item))

    def status(self) -> list[dict]:
        return [
            {**asdict(server), "status": "configured" if server.enabled else "disabled"}
            for server in self._servers.values()
        ]


mcp_adapter = MCPAdapter()
