# NEXUS

NEXUS is a local-first AI operations layer for running a business: models,
memory, projects, agents, automations, and a local runner do the work, and a
human approves every write. It is built with FastAPI, React, SQLite/PostgreSQL,
Ollama, Gemini, and OpenAI-compatible APIs, and includes persistent conversations
and memory, project retrieval, approval-gated tools, integrations, specialist
agents, push-to-talk voice, controlled automations, and retryable UI error handling.

The current implementation baseline is V2.35.0. The home page is the Briefing:
what needs sign-off, what ran since the last visit, what failed or was blocked,
and spend against the monthly cap. Chat is one step away, with streaming
markdown replies and a searchable model picker backed by the synced OpenRouter
catalog (free and frontier models under a hard monthly spend cap), self-hosted
OmniRoute, FreeLLMAPI, and AirLLM gateways. Authentication, approvals, and file
access are hardened, and an optional free public chat mode for anonymous guests
runs as a separate, chat-only deployment.

Today NEXUS serves a single owner-operator. Team accounts with roles and
separate workspaces for customer businesses are planned and not yet built.

The V2.2 Operations Matrix reports which providers and services are ready,
policy-blocked, or awaiting configuration instead of presenting every catalog
entry as immediately usable.

V2.3 adds approval-gated offline speech through the outbound local runner. Install
`requirements-runner.txt` on the paired machine to use its system voices without
sending response text to a cloud TTS service.

V2.4 adds an optional offline wake-word companion. It must be launched with an
explicit `--enable` flag, uses an allow-listed openWakeWord ONNX model, and does
not retain or upload microphone frames. See [`docs/RUNNER.md`](docs/RUNNER.md).

V2.5 adds authenticated manual Provider Connections for Gemini, OpenRouter,
Groq, OpenAI, Pollinations, and allow-listed compatible APIs. Every key is tested
with a read-only provider request, never echoed to the browser, and either kept
session-only or encrypted at rest with an operator-managed Fernet key.

V2.6 adds per-message chat actions: delete with confirmation, pin to long-term
memory, add to the approved project knowledge index, and integrate through a
configured model only after an exact provider/content preview and final confirmation.

V2.7 adds approval-gated media and volume controls to the Windows local runner.
Only seven fixed actions are accepted, repeat counts are capped, and no arbitrary
key, executable, or shell input can cross the runner boundary.

V2.8 adds an approval-gated application launcher. The paired machine owns a
small `NEXUS_RUNNER_APP_ALLOWLIST` of application IDs mapped to absolute argument
arrays; NEXUS can submit only an ID, never a path or arbitrary arguments.

V2.9 adds approval-gated screenshots. The local runner caps and PNG-encodes a
capture, uploads it only while the matching authenticated job is running, and
stores it in protected Media Studio storage rather than exposing a filesystem path.

## Release history

| Release | GitHub milestone | Primary outcome |
| --- | --- | --- |
| Foundation | Initial local agent through secure web deployment | FastAPI/React command center, Ollama, conversations, memory, retrieval, approvals, voice, automations, specialists, and Render deployment |
| V1.7 | Production foundation | CI, readiness, request tracing, security headers, and deployment operations |
| V1.8 | Secure multi-model gateway | Gemini, Ollama, OpenRouter, Groq, OpenAI-compatible routing, fallback, and paid-model policy |
| V1.9 | Multimodal media | Protected image understanding plus pluggable image and video workflows |
| V2.0 | Remote MCP runtime | Allow-listed Streamable HTTP MCP tools and bounded specialist execution |
| V2.1 | Real-world client | Installable PWA and outbound-only approval-gated local runner |
| V2.2 | Operational hardening | Operations Matrix, capacity diagnostics, Qwen3.8 discovery, and recovery testing |
| V2.3 | Safe local speech | Approval-gated offline system speech through `pyttsx3` |
| V2.4 | Offline wake word | Explicitly enabled openWakeWord ONNX companion with no audio retention or upload |
| V2.5 | Provider Connections | UI credential verification, rotation, encrypted persistence, and immediate runtime linking |
| V2.6 | Chat message actions | Delete, Pin, Add to Project, and preview-confirmed provider integration |
| V2.7 | Media and volume controls | Fixed approval-gated Windows media-key operations through the local runner |
| V2.8 | Allowlisted application launcher | Local-only configured application IDs with fixed argument arrays |
| V2.9 | Protected screenshots | Approval-gated local capture with authenticated protected-media upload |
| V2.10 | Structured research | Bounded DuckDuckGo search and Google News RSS adapters |
| V2.11 | Confirmed messaging | Consent-bound SMTP preview and final approval workflow |
| V2.12 | Local GGUF inference | Fixed no-shell llama.cpp execution with bounded inputs |
| V2.13 | Tray companion | Explicitly launched Windows online, attention, and offline states |
| V2.14 | Intent routing | Non-executing safety and approval route visualization |
| V2.15 | Multi-agent orchestration | Preview-confirmed bounded specialist plans |
| V2.16 | Live agent operations | Durable redacted events and background execution |
| V2.17 | Operator recovery | Idempotent cancellation and interrupted-run recovery |
| V2.18 | Adjustable workspace | Independent scrolling, compact mode, and sidebar resizing |
| V2.19 | Conversation organization | Search, rename, pin, archive, and restore controls |
| V2.20 | Conversation recovery | Recently deleted recovery, purge confirmation, and sorting |
| V2.21 | Bulk conversation management | Sidebar selection and batch archive, restore, delete, and purge |
| V2.22 | Secret-safe file tools | One shared policy keeps secrets, VCS metadata, logs, and databases out of file tools, indexing, and the runner, with credential redaction |
| V2.23 | Authentication hardening | Fail-closed API without a token, per-client rate limits, failed-login lockout, proxy-aware HTTPS, non-root container |
| V2.24 | Approval step-up | Passphrase required to approve runner, messaging, Terraform, and privileged actions; single-execution approvals |
| V2.25 | Streaming chat | Server-sent-event replies with live tool status and a stop control |
| V2.26 | Routed frontend | Modular pages with real URLs, grouped navigation, and a live approvals badge |
| V2.27 | Command palette and approvals inbox | Ctrl/Cmd+K palette, approvals drawer, in-app dialogs, undo, and accessibility improvements |
| V2.28 | OpenRouter catalog sync | Synced free and frontier models with prices and a hard monthly paid-model budget |
| V2.29 | Self-hosted gateways | OmniRoute and FreeLLMAPI providers with synced model lists |
| V2.30 | AirLLM sidecar | Optional OpenAI-compatible AirLLM server for large models on a GPU machine |
| V2.31 | Chat-first interface | Centered conversation, markdown replies, searchable model picker, and a collapsible workspace menu |
| V2.32 | Runtime and test reliability | FastAPI lifespan startup and throwaway test storage |
| V2.33 | Public guest mode | Anonymous chat-only service with per-guest history, quotas, and a shared frontier pool |
| V2.34 | Guest experience | No-sign-up chat UI, date-grouped history, mobile drawer, select mode, and copy actions |
| V2.35 | Public deployment | Deployment guide, privacy and terms pages, hashed network addresses, and no access logging |

## Live deployment and demo status

The existing authenticated NEXUS deployment is running at
[nexus-command-center-r3h8.onrender.com](https://nexus-command-center-r3h8.onrender.com/).
It still serves an earlier published build; the Briefing interface described
below is in this repository and reaches that site at the next approved deploy.
The protected application uses Gemini for online inference and Neon PostgreSQL
for persistent data. Its public health endpoint is available at
[`/health`](https://nexus-command-center-r3h8.onrender.com/health); application
APIs require the configured NEXUS bearer token.

An anonymous recruiter demo is available as a static read-only walkthrough at
[rbgdgar.github.io/nexus-command-center-showcase](https://rbgdgar.github.io/nexus-command-center-showcase/).
The full backend demo is live at
[nexus-command-center-demo.onrender.com](https://nexus-command-center-demo.onrender.com/)
as an isolated read-only deployment. It
uses `NEXUS_DEMO_MODE=true`, disposable fictional data, no provider keys,
no runner credentials, and no production database. The verified backend reports
`demo_mode: true` and `authentication_required: false`.
Do not use the
token-protected URL as the recruiter demo.

The delivery sequence is documented in [`ROADMAP.md`](ROADMAP.md), and production
procedures are maintained in [`docs/OPERATIONS.md`](docs/OPERATIONS.md).
For a start-to-current overview, see [`docs/PROJECT-SUMMARY.md`](docs/PROJECT-SUMMARY.md)
and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

For recruiter-friendly capabilities and the tokenless V2.21 walkthrough, see the
[NEXUS recruiter showcase repository](https://github.com/rbgdgar/nexus-command-center-showcase)
or open the [live static demo](https://rbgdgar.github.io/nexus-command-center-showcase/)
or [full Render demo](https://nexus-command-center-demo.onrender.com/).
The showcase is separate from this token-protected deployment.

## Full project source and local development

The runnable source, environment template, Docker configuration, tests, and
frontend are maintained in the [main repository](https://github.com/rbgdgar/nexus-command-center).
The following commands apply when working from that repository.

## Prerequisites

- Python 3.12+
- Node.js and npm
- Ollama with `qwen3:4b` (or configure `NEXUS_MODEL_NAME`)

## Setup

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
npm --prefix frontend install
Copy-Item .env.example .env
```

## Run locally

Start Ollama, then use separate terminals from the repository root:

```powershell
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
npm --prefix frontend run dev
```

Open `http://localhost:5173`. The API health endpoint is
`http://127.0.0.1:8000/health`.

## Validate

```powershell
python -m compileall backend tests
python -m unittest discover -v
python -c "from backend.main import app; print('API OK', app.version)"
npm --prefix frontend run lint
npm --prefix frontend run build
git status --short
```

Runtime data is stored under `data/` and is intentionally ignored. Never commit
`.env`, databases, virtual environments, dependency folders, logs, caches, or
frontend build output.

## Model providers

Ollama remains the default for fully local use. To use Gemini online, create a
free-tier API key in Google AI Studio and set these values outside Git:

```powershell
$env:NEXUS_MODEL_PROVIDER = "gemini"
$env:NEXUS_GEMINI_API_KEY = "your-key"
$env:NEXUS_GEMINI_MODEL_NAME = "gemini-3.7-flash"
```

Never commit the API key. Cloud deployments must load it from a managed secret.

NEXUS exposes a capability and cost-aware catalog at `/api/models`. The online
free-first default is Gemini 3.7 Flash. Optional OpenRouter (`openrouter/free`) and
Groq free-plan routes can be enabled by adding their API keys as cloud secrets.
Ollama remains the no-API-cost local option. Provider setup, cost policy, and
current source references are documented in [`docs/MODELS.md`](docs/MODELS.md).

### More models: OpenRouter catalog, gateways, and AirLLM

| Source | What it adds | How to enable |
| --- | --- | --- |
| OpenRouter catalog | Every OpenRouter text model, synced at startup (`POST /api/models/sync` to refresh), with context length and per-million-token prices | `NEXUS_OPENROUTER_API_KEY`; free models work immediately |
| Frontier models | Paid frontier models from the major labs through OpenRouter, shown with their prices | Also set `NEXUS_ALLOW_PAID_MODELS=true` |
| OmniRoute | Self-hosted gateway in front of many providers; its `/v1/models` list is synced | `NEXUS_OMNIROUTE_BASE_URL=http://localhost:20128/v1` |
| FreeLLMAPI | Self-hosted pool of provider free tiers behind one endpoint | `NEXUS_FREELLM_BASE_URL=http://localhost:3001/v1` |
| AirLLM | Large open models on a modest NVIDIA or Apple Silicon GPU through `scripts/nexus_airllm_server.py` | `NEXUS_AIRLLM_BASE_URL=http://localhost:8765/v1` |

Paid calls are metered per request from the provider-reported cost (or token usage
times catalog price) and refused once the month's total reaches
`NEXUS_PAID_MONTHLY_BUDGET_USD` (default `5`). Check usage at `GET /api/usage/spend`.
Gateway URLs must be HTTPS or loopback HTTP, gateway models are treated as free
unless `NEXUS_<GATEWAY>_COST_TIER=paid`, and provider keys for a gateway are stored
in the gateway, not in NEXUS. AirLLM is slow by design and is not useful on CPU-only
or integrated-GPU machines; install `requirements-airllm.txt` only on the GPU host.

The authenticated **Provider Connections** page can verify and link credentials
without restarting NEXUS. Set `NEXUS_ACCESS_TOKEN` before enabling UI writes. For
durable connections, generate a Fernet key once and store it as
`NEXUS_PROVIDER_SECRET_ENCRYPTION_KEY` in the local or cloud secret manager:

```powershell
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Never rotate that encryption key until UI-managed provider credentials have been
disconnected or re-entered; losing it makes their encrypted database values unreadable.

For local inference, `qwen3:4b` remains the practical default on ordinary PCs.
Qwen3.8 27B can be installed with `ollama pull qwen3.8:27b`, but its 18 GB model
artifact requires substantially more runtime memory than a 16 GB machine can
provide reliably. Run `python scripts/check_local_readiness.py` before selecting it.

## Multimodal media

Media Studio accepts JPEG, PNG, and WebP uploads for vision-capable models. It
also provides pluggable image generation and asynchronous video generation.
Pollinations is the free-credit option and requires `NEXUS_POLLINATIONS_API_KEY`;
OpenAI image and video generation remains disabled unless paid models are
explicitly enabled. See [`docs/MEDIA.md`](docs/MEDIA.md) for provider and storage
details.

## Remote MCP and specialists

Version 2.0 connects to allow-listed Streamable HTTP MCP servers and makes
discovered tools available to NEXUS and its bounded specialist runs. The public
OpenAI documentation MCP is configured by default. The official GitHub remote
MCP can be enabled with a fine-grained token stored in `NEXUS_GITHUB_TOKEN`.
Configuration and safety rules are documented in [`docs/MCP.md`](docs/MCP.md).

## Free public chat

The same code can run as a free, no-sign-up public chat by deploying a second
service with `NEXUS_PUBLIC_MODE=true`. Visitors chat anonymously with every ready
model, keep a private history that is deleted after 30 idle days, and have daily
fair-use limits; frontier models draw on a capped monthly pool and fall back to
free models when it is spent. The public service exposes only chat routes: tools,
files, memory, approvals, the runner, and every operator page return 404 there.
Setup, limits, and capacity notes are in [`docs/PUBLIC.md`](docs/PUBLIC.md).

## Interface

The home page (`/`) is the **Briefing**. Four figures show how many actions need
sign-off, how many ran clean since the last visit, how many failed or were
blocked, and the month's spend. Below them are the sign-off queue, where each
request lists its tool and arguments and can be approved or rejected in place,
an activity log that marks where you were last here, the spend cap, services
that need setup, and the next scheduled automations. An ask box starts a new
chat from the Briefing.

**Chat** (`/chat`) keeps conversations in a panel beside the thread, grouped by
date, with search, archive, and bulk selection. Replies stream as markdown,
including tables and code blocks with copy buttons; raw HTML from model output
is never rendered. The model picker searches every configured model, grouped
into ready, frontier, free, gateway, and local models, and explains why any
model is unavailable.

The left rail lists every page in three groups (daily, workspace, system), and
each page has its own URL. Press `Ctrl+K` (`Cmd+K` on macOS) for the command
palette to jump to pages, recent conversations, or actions. The **Approvals**
button in the top bar shows the number waiting and opens the queue from any page.

States are always a word plus a shape, never colour alone, and API terms are
shown in plain language ("Ran", "Needs setup", "Needs sign-off"). The interface
is light by default with a dark theme, and works at phone width, where the rail
and the conversation list become drawers. The visual system is described in
[`DESIGN.md`](DESIGN.md) and the product brief in [`PRODUCT.md`](PRODUCT.md).

The public guest service shows chat only.

## Installable client and local runner

The production frontend is an installable PWA with an offline application shell,
mobile layout, and automatic reconnect status. API responses and bearer tokens
are never placed in the service-worker cache.

The Local Runner page pairs a machine and queues fixed allow-listed operations
over outbound HTTPS polling. It exposes no local port and cannot execute arbitrary
shell commands. Read-only inspection runs automatically; creating a new text file
requires approval and existing files cannot be overwritten. Setup and recovery
commands are in [`docs/RUNNER.md`](docs/RUNNER.md).

For an internet deployment, also set a high-entropy `NEXUS_ACCESS_TOKEN`. The
browser keeps this token in session storage and sends it only as an HTTPS bearer
token. When this setting is empty, NEXUS answers API calls only from direct
loopback clients and returns `503` to everyone else, including proxied traffic.
Every API client is rate limited (300 requests/minute, 30/minute for model,
media, research, and agent calls), and 10 failed tokens in 5 minutes lock that
client out for the rest of the window. The container runs as a non-root user and
trusts the platform proxy's `X-Forwarded-Proto` so HTTPS checks and HSTS apply.

Approving runner jobs, outbound messages, Terraform apply, or any privileged tool
also requires `NEXUS_APPROVAL_PASSPHRASE`, entered on the approval card and sent
only in the `X-NEXUS-Approval` header. With an access token configured, those
approvals are refused until the passphrase is set; five wrong attempts pause
step-up approvals for 15 minutes. A stolen access token alone can no longer
approve actions that leave NEXUS.

## Online deployment

Online instances use a pooled Neon PostgreSQL connection in
`NEXUS_DATABASE_URL`; local development continues to use SQLite when that value
is empty. Create a Neon Free project, copy its pooled connection string, and
keep it only in host or GitHub secrets.

To copy existing local data once into an empty Neon database:

```powershell
python scripts/migrate_sqlite_to_postgres.py `
  --database-url "postgresql://...-pooler.../neondb?sslmode=require"
```

The migration refuses to write to a non-empty target to prevent duplicate
messages or history.

### Primary: Google Cloud Run

The GitHub workflow in `.github/workflows/deploy-cloud-run.yml` uses keyless
Workload Identity Federation and deploys from `main`. Configure these GitHub
repository settings, then set the `GCP_DEPLOY_ENABLED` variable to `true`:

- Variables: `GCP_PROJECT_ID`
- Secrets: `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_SERVICE_ACCOUNT`,
  `NEXUS_DATABASE_URL`, `NEXUS_GEMINI_API_KEY`, `NEXUS_ACCESS_TOKEN`

Cloud Run is configured with zero minimum instances and one maximum instance to
limit exposure, but Google Cloud still requires a billing account and budgets
are alerts rather than hard spending caps.

### Strict no-billing switch: Render

The root `render.yaml` creates a Free Docker web service. Connect this GitHub
repository as a Render Blueprint without adding a payment method, then enter
`NEXUS_DATABASE_URL`, `NEXUS_GEMINI_API_KEY`, and `NEXUS_APPROVAL_PASSPHRASE`
(12+ characters, different from the access token) when prompted. Render generates
the access token. Copy that generated value from the service environment to log
in to NEXUS. Without the approval passphrase, runner, messaging, and Terraform
approvals are refused.

Without a payment method, Render suspends free services instead of charging when
included usage is exhausted. Free services sleep after inactivity and can take
about a minute to wake, so this target is a safe fallback rather than an
always-on production host.

## Safety model

Read-only tools can run automatically. Writes and privileged actions require an
approval record, while destructive tools are blocked. Runner, messaging,
Terraform, and privileged approvals additionally require the approval passphrase,
and each approval executes at most once. Project indexing is restricted to
approved roots, and infrastructure commands use allow-listed argument arrays
without a shell.

File tools, project indexing, and the local runner share one exclusion policy:
`.env` files, VCS metadata, dependencies, build output, logs, databases, and key
material are never listed or read, even through symlinks, and well-known
credential formats are redacted before file content reaches a model. Paid model
use is capped by the monthly budget, and chat input is limited to 20,000
characters.
