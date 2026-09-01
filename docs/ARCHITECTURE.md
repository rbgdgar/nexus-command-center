# NEXUS architecture

The diagram shows the protected production path, local-first path, and the
separate anonymous recruiter walkthrough. The static walkthrough has no backend
or secrets; the optional full demo uses the same application with demo-mode
write blocking and disposable data.

```mermaid
flowchart TB
    User[User browser or installed PWA]
    Host[Render protected service or optional Cloud Run]
    Showcase[GitHub Pages recruiter walkthrough\nstatic, read-only, no token]
    UI[React/Vite Command Center\nchat, agents, media, runner, approvals]
    API[FastAPI application\nrequest IDs, auth, security headers]
    Core[Core services\nconversations, memory, projects, automations, voice]
    Safety[Safety + Approval Manager\nread-only auto / safe-write approval / destructive blocked]
    Models[Model Gateway\nGemini free-first | OpenRouter | Groq | Ollama\nOpenAI paid opt-in]
    Media[Media Service\nimage understanding | image generation | video jobs]
    MCP[MCP Runtime\nHTTPS Streamable HTTP, auth refs, allowlists]
    Agents[Specialist Agents\nbounded plans using registered tools]
    RunnerAPI[Runner API\npairing, queue, poll, result, heartbeat]
    DB[(Neon PostgreSQL online\nor SQLite local)]
    Assets[(Protected media assets\nlocal data/media)]
    RemoteModels[Online model APIs]
    RemoteMCP[Allow-listed MCP servers\nOpenAI Docs / optional GitHub]
    Machine[User workstation\nLocal Runner process]
    Tools[Fixed runner tools\nGit, system info, list/read, create-only file]
    Ollama[Ollama local models]

    User --> Host --> UI --> API
    User -. anonymous viewing .-> Showcase
    API --> Core
    API --> Safety
    Core --> DB
    Safety --> Models
    Safety --> Media
    Safety --> MCP
    Safety --> Agents
    Models --> RemoteModels
    Models --> Ollama
    Media --> RemoteModels
    MCP --> RemoteMCP
    Agents --> MCP
    Agents --> Models
    API --> RunnerAPI
    RunnerAPI -. outbound HTTPS polling .-> Machine --> Tools
    Media --> Assets
    API --> DB
```

## Request flow

```mermaid
sequenceDiagram
    participant U as User/PWA
    participant A as FastAPI
    participant S as Safety + approvals
    participant P as Provider or MCP
    participant D as Database/assets

    U->>A: HTTPS request with bearer token
    A->>S: classify operation and enforce policy
    alt read-only
        S->>P: execute allow-listed request
        P-->>S: result
    else safe write
        S-->>U: approval required
        U->>A: approve or deny
        S->>P: execute only after approval
        P-->>S: result
    else destructive
        S-->>U: blocked
    end
    S->>D: persist conversation, job, audit metadata
    A-->>U: response with request/job status
```

## Environment mapping

| Concern | Local | Online |
| --- | --- | --- |
| UI/API | `127.0.0.1` FastAPI + Vite | Render web service |
| Database | SQLite under ignored `data/` | Neon pooled PostgreSQL |
| Inference | Ollama or configured API | Gemini free-tier by default |
| Files/media | Local ignored directories | Ephemeral Render filesystem unless external storage is added |
| Machine actions | Local Runner process | Same runner polls outbound to the online API |
| Deployment | Manual/local | GitHub Actions validation; Render Blueprint; optional Cloud Run workflow |
| Recruiter demo | Not applicable | GitHub Pages walkthrough; optional isolated Render demo with `NEXUS_DEMO_MODE=true` |
