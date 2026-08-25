# NEXUS

NEXUS is a local-first personal AI operating layer built with FastAPI, React,
SQLite, and Ollama. Version 1.3 includes persistent conversations and memory,
project retrieval, approval-gated tools, integrations, specialist agents,
push-to-talk voice, controlled automations, and retryable UI error handling.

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

## Safety model

Read-only tools can run automatically. Writes and privileged actions require an
approval record, while destructive tools are blocked. Project indexing is
restricted to approved roots, and infrastructure commands use allow-listed
argument arrays without a shell.
