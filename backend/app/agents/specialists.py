from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class SpecialistAgent:
    name: str
    description: str
    capabilities: tuple[str, ...]


SPECIALISTS = (
    SpecialistAgent("Developer Agent", "Repository and application engineering", ("files", "git", "project knowledge")),
    SpecialistAgent("DevOps Agent", "Delivery, containers, and infrastructure workflows", ("docker", "terraform", "workflows")),
    SpecialistAgent("Cloud Agent", "Cloud account and resource inspection", ("aws", "azure", "future:gcp")),
    SpecialistAgent("Kubernetes Agent", "Cluster workload diagnostics", ("contexts", "workloads", "events", "logs")),
    SpecialistAgent("Research Agent", "Evidence-oriented information synthesis", ("project knowledge", "integrations")),
)


def list_specialist_agents() -> list[dict]:
    return [{**asdict(agent), "capabilities": list(agent.capabilities), "orchestrator": "NEXUS"} for agent in SPECIALISTS]
