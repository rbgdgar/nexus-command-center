from backend.app.knowledge import get_index_status, index_project, search_project_knowledge
from backend.app.memory.long_term import (
    forget_memory,
    list_memories,
    remember_fact,
    search_memory,
    update_memory,
)
from backend.app.security.safety import ApprovalManager, RiskLevel, ToolDefinition, ToolRegistry
from backend.app.tools.docker_tools import get_docker_version, list_docker_containers, list_docker_images
from backend.app.tools.file_tools import find_files, list_files, read_text_file
from backend.app.tools.git_tools import get_git_branch, get_git_diff, get_git_status, get_recent_commits
from backend.app.tools.system_tools import (
    get_cpu_usage,
    get_disk_usage,
    get_memory_usage,
    get_running_processes,
    get_system_info,
)


tool_registry = ToolRegistry()


def _register(function, category, risk=RiskLevel.READ_ONLY, writes=False, approval=False):
    tool_registry.register(ToolDefinition(
        name=function.__name__, category=category, risk_level=risk,
        writes=writes, approval_required=approval, function=function,
    ))


for function in (get_system_info, get_cpu_usage, get_memory_usage, get_disk_usage, get_running_processes):
    _register(function, "system")
for function in (list_files, read_text_file, find_files):
    _register(function, "files")
for function in (get_git_status, get_git_branch, get_recent_commits, get_git_diff):
    _register(function, "git")
for function in (get_docker_version, list_docker_containers, list_docker_images):
    _register(function, "docker")
for function in (search_memory, list_memories):
    _register(function, "memory")
for function in (remember_fact, update_memory):
    _register(function, "memory", RiskLevel.SAFE_WRITE, True, True)
_register(forget_memory, "memory", RiskLevel.DESTRUCTIVE, True, True)
for function in (search_project_knowledge, get_index_status):
    _register(function, "projects")
_register(index_project, "projects", RiskLevel.SAFE_WRITE, True, True)


approval_manager = ApprovalManager(tool_registry)


def initialize_safety():
    approval_manager.initialize()
