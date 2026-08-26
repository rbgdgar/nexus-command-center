# NEXUS local runner

The V2.1 runner lets the hosted Command Center inspect an explicitly approved
local directory while keeping the machine behind its firewall. The local process
initiates every HTTPS request; NEXUS never opens or connects to an inbound port.

## Pair and start

1. Open **Local Runner** in the hosted app and pair a machine.
2. Copy the one-time runner ID and token immediately.
3. In a local PowerShell terminal at the repository root, set the values only for
   that process and choose the one approved root:

```powershell
$env:NEXUS_URL = "https://nexus-command-center-r3h8.onrender.com"
$env:NEXUS_RUNNER_ID = "<one-time node id>"
$env:NEXUS_RUNNER_TOKEN = "<one-time runner token>"
$env:NEXUS_RUNNER_ROOT = "C:\Workspace\AI\experiments\ai-playground"
.\.venv\Scripts\python.exe scripts\nexus_runner.py
```

Do not place the runner token in Git, command-line arguments, screenshots, or the
hosted application token field. If it is exposed, disable that runner in the UI,
pair a replacement node, and use the new credentials.

## Tool boundary

The runner supports only `system_info`, `git_status`, `git_diff`, `list_files`,
`read_text_file`, and `create_text_file`. It uses argument-array subprocess calls
with `shell=False` only for Git. Paths must remain below `NEXUS_RUNNER_ROOT` and
secret, VCS, dependency, generated, runtime database, cache, and log locations
are excluded.

`create_text_file` is approval-gated in the hosted Activity page and uses
create-only mode, so it cannot replace an existing file. There are no delete,
process-control, package-install, Git-write, Docker-write, Terraform, or arbitrary
command operations.

Use `--once` for a single poll during diagnostics. The default loop waits ten
seconds between polls and safely retries transient network failures.
