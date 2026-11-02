# NEXUS roadmap

Milestones are delivered sequentially. Each version receives the complete validation
gate in `AGENTS.md`, one dedicated commit, and a GitHub push before work continues.

## V1.7 - Production foundation (completed)

- Continuous integration for backend and frontend validation.
- Dependency readiness, request tracing, security headers, and deployment smoke tests.
- Operational procedures for secrets, deployment, rollback, and diagnostics.

## V1.8 - Secure multi-model gateway (completed)

- Capability-based model catalog and per-request model selection.
- Gemini, Ollama, OpenAI, and configurable OpenAI-compatible endpoints.
- Free-first routing, explicit cost labels, fallback policy, and provider health.

## V1.9 - Multimodal media (completed)

- Image inputs for model-based understanding and extraction.
- Pluggable image generation and asynchronous video generation.
- Safe upload validation, media metadata persistence, and command-center UI.

## V2.0 - Remote MCP and agent runtime (completed)

- Streamable HTTP MCP connections with authentication references and allowlists.
- Capability discovery, health checks, and specialist-agent readiness reporting.
- Remote tools remain subject to the NEXUS approval and destructive-action policy.

## V2.1 - Real-world client (completed)

- Installable PWA, resilient reconnect behavior, and mobile interaction.
- Secure outbound-only local runner contract for approved machine operations.
- End-to-end deployment checks and recovery documentation.

## V2.2 - Operational hardening (completed)

- Provider and service readiness matrix with explicit ready, blocked, and setup states.
- Qwen3.8 local-model discovery plus capacity-aware setup diagnostics.
- Authenticated PWA, SQLite backup recovery, and interrupted-runner recovery tests.
- Original cinematic operations HUD inspired by synthetic-intelligence interfaces.

## V2.3 - Safe local speech output (completed)

- Approval-gated `speak_text` capability on the outbound-only local runner.
- Offline `pyttsx3` system speech with bounded text, rate, volume, and voice selection.
- Structured Command Center controls and runner-specific dependency installation.

## V2.4 - Offline wake-word companion (completed)

- Explicitly enabled local 16 kHz microphone listener using openWakeWord ONNX.
- Allow-listed pretrained phrases, bounded detection threshold, and activation cooldown.
- No audio retention or upload; activation can only report an event or open a validated Command Center URL.

## V2.5 - Manual provider connections (completed)

- Authenticated UI connection forms for Gemini, OpenRouter, Groq, OpenAI, Pollinations, and compatible APIs.
- Read-only credential verification with masked status, rotation, disconnect, and immediate runtime availability.
- Fernet-encrypted database persistence when an operator secret is configured; otherwise explicitly session-only.
- Compatible endpoints restricted to loopback or an operator-configured HTTPS host allowlist.

## V2.6 - Durable chat message actions (completed)

- Stable message identities with Delete, Pin, Add to Project, and Integrate controls.
- Pins become durable long-term notes; project additions remain searchable across source reindexing.
- Integration preview performs no provider request and shows provider, model, cost tier, instruction, and message size.
- Final integration confirmation sends only to the selected configured model with tools disabled.

## V2.7 - Fixed media and volume controls (completed)

- Approval-gated local-runner operation for play/pause, next, previous, stop, mute, volume down, and volume up.
- Fixed Windows media-key map with no arbitrary virtual-key or executable input.
- Bounded repeat count and structured Command Center controls.

## V2.8 - Allowlisted application launcher (completed)

- Approval-gated `launch_app` runner operation that accepts only a local application ID.
- Paired-machine `NEXUS_RUNNER_APP_ALLOWLIST` maps IDs to existing absolute executable argument arrays.
- No browser or server executable paths, arbitrary arguments, or shell execution.

## V2.9 - Protected screenshot capture (completed)

- Approval-gated `capture_screenshot` runner operation with no user-supplied arguments.
- Bounded PNG capture uploaded outbound only while its matching authenticated runner job is active.
- Screenshots use existing protected Media Studio storage and authenticated asset delivery.

## V2.10 - Structured search and news adapters (completed)

- Read-only, bounded structured search through DuckDuckGo's public instant-answer API.
- Read-only current-news summaries through Google News RSS, without article-page fetching.
- HTTPS-only result URLs, no credential forwarding or query persistence, and a dedicated Research view.

## V2.11 - Confirmed contact and messaging integration (completed)

- SMTP plain-text email to manually recorded, consent-bound contacts only.
- A consent source, subject, timestamp, optional expiry, and immediate opt-out block are required safeguards.
- Message preview plus a final approval are required before an outbound delivery attempt; audit history excludes message bodies.

## V2.12 - Direct GGUF llama.cpp provider (completed)

- Direct local GGUF inference uses only an existing absolute `llama-cli` executable and existing absolute `.gguf` model path.
- Execution is a bounded fixed argument array with no shell, 120-second timeout, and no tool or vision support.

## V2.13 - Windows tray companion states (completed)

- Explicitly launched tray companion shows online, attention, or offline state from health and readiness checks.
- It opens only a validated HTTPS or loopback Command Center URL and exposes no listener.

## V2.14 - Intent-routing visualization (completed)

- Non-executing intent preview shows classifier, safety policy, destination, risk level, and approval boundary.

## V2.15 - Bounded multi-agent orchestration (completed)

- Server-stored execution plans preview the exact registered specialists, provider, model, risk, and limits before any model call.
- Up to four specialists run with one provider call each plus one final synthesis call, a 90-second overall timeout, empty tool lists, and recursive delegation disabled.
- Destructive objectives remain blocked; safe-write objectives must pass through the existing approval queue before analysis can run.
- Completed plans retain per-specialist contributions and failures with a consolidated execution summary.

## V2.16 - Live agent operations (completed)

- Preview-confirmed plans can start once in the background while an authenticated event stream reports queued, running, specialist, synthesis, and terminal states.
- The event timeline is durable across page refreshes and contains metadata only; objectives, prompts, responses, credentials, and raw exceptions are excluded.
- The existing synchronous execution contract remains available, and all V2.15 provider-call, timeout, tool, recursion, approval, and destructive-action limits remain enforced.

## V2.17 - Operator control and recovery (completed)

- Authenticated operators can request an idempotent stop for queued or running orchestration plans without granting specialists any new capability.
- Queued plans cancel before provider work begins; running plans stop through local task cancellation plus durable cooperative checks between bounded provider stages.
- Interrupted active records close only after the fixed 90-second execution limit and a 30-second recovery grace window, with metadata-only recovery events.
- Graceful application shutdown requests cancellation for active local runs, while destructive actions, tools, recursive delegation, approval rules, and provider-call limits remain unchanged.

## V2.18 - Adjustable workspace and conversation deletion (completed)

- The desktop sidebar and main workspace scroll independently within the viewport.
- Operators can resize the sidebar from 220 to 420 pixels or switch to a persistent compact mode.
- Every conversation has a directly accessible, explicitly confirmed delete control that cascades only its local messages and action metadata.
- Small-screen layouts retain access to conversations while reverting to natural document scrolling.

## V2.19 - Conversation organization (completed)

- Rename, pin, archive, and search conversations from the sidebar.
- Preserve bounded titles and explicit controls while keeping archived chats out of the default active list.

## V2.20 - Conversation recovery and sorting (completed)

- Recover recently deleted conversations before a bounded retention deadline or permanently purge them with confirmation.
- Sort active, archived, and deleted conversations by recent activity, creation time, or title.

## V2.21 - Bulk conversation management and sidebar polish (completed)

- Select conversations directly from the sidebar and apply batch archive, restore, delete, or purge actions.
- Surface visible-selection counts and bulk controls so sidebar cleanup feels more deliberate and faster.
- Add clearer selected-state feedback to the sidebar conversation list while keeping the main workspace unchanged.

## V2.22 - Secret-safe file tools (completed)

- Backend file tools resolve below the configured NEXUS_PROJECT_ROOT and reject secrets, VCS metadata, dependencies, generated output, logs, databases, and key material, including through symlinks.
- Listing and search hide excluded entries; reads are capped at 2 MB and redact well-known credential formats before content reaches a model.
- Project indexing and the outbound runner use the same policy; a parity test keeps the runner's standalone copy identical.

## V2.23 - Authentication hardening (completed)

- Without NEXUS_ACCESS_TOKEN the API serves only direct, un-proxied loopback clients; remote and proxied callers receive 503 unless an explicit unsafe override is set.
- In-memory sliding-window limits apply per client (300/min overall, 30/min for model, media, research, agent, and provider-key calls), and repeated invalid tokens lock the client out with Retry-After.
- Bearer comparison is byte-safe, list endpoints have bounded limits, and CORS methods and headers are explicit.
- The container runs as an unprivileged user and trusts the platform proxy's forwarded scheme, so HTTPS-only checks and HSTS work behind Render; Dependabot watches pip, npm, Actions, and Docker.

## V2.24 - Approval step-up (completed)

- Approving runner, messaging, Terraform, or privileged tools requires NEXUS_APPROVAL_PASSPHRASE in the X-NEXUS-Approval header; denials and low-impact writes such as memory stay one-click.
- Token-protected deployments refuse step-up approvals until a passphrase of 12+ characters that differs from the access token is configured; five wrong attempts pause step-up for 15 minutes.
- Approval cards prompt for the passphrase without storing it, and the public config exposes only whether step-up is enforced and ready.
- Approvals are claimed atomically before execution, so concurrent decisions cannot run the same action twice.

## V2.25 - Streaming chat (completed)

- POST /api/chat/stream sends start, text delta, metadata-only tool, done, and safe error events; the existing /api/chat contract is unchanged.
- Gemini and OpenAI-compatible providers stream natively; other providers emit their complete reply as one delta, and fallback switches providers only before any text has been sent.
- The chat shows text as it arrives, tool chips (done, waiting for approval, blocked, failed), and a Stop button; stopping or failing cancels generation, persists nothing, and removes an empty new conversation.
- Chat messages are bounded to 20,000 characters on both chat endpoints.

## V2.26 - Frontend architecture and routing (completed)

- The 2,150-line App.jsx is split into an API client, shared components, and one module per page, with code moved without behaviour changes.
- Every page has a real URL (for example /memory and /operations) with working back/forward, per-page titles, and aria-current; the backend serves the app shell for client routes while assets and /api paths still return 404.
- Navigation is grouped into Chat, Workspace, Agents, and System, and the Activity link shows a pending-approval badge refreshed through TanStack Query every 15 seconds.
- The PWA shell cache version is bumped so installed clients pick up the new shell.

## V2.27 - Command palette and approvals inbox (completed)

- Ctrl/Cmd+K opens a command palette for pages, recent conversations, new chat, and approvals with full keyboard navigation.
- A workspace toolbar opens an approvals inbox drawer that shows each pending tool, its arguments, and the passphrase field where step-up applies.
- All browser confirm and prompt dialogs are replaced by accessible in-app dialogs; moving a conversation to Recently deleted happens immediately with an Undo toast, while irreversible actions keep an explicit danger confirmation.
- A skip link, visible focus outlines, and a global reduced-motion rule improve keyboard and motion accessibility.

## V2.28 - OpenRouter catalog sync and spend cap (completed)

- NEXUS syncs OpenRouter's public model list at startup or on demand, caches it in the database, and lists every text model with context length and per-million-token prices; unknown or variable pricing is excluded.
- Free models are usable immediately with an OpenRouter key; paid and frontier models stay behind NEXUS_ALLOW_PAID_MODELS.
- Every paid call is metered from provider-reported cost or token usage, recorded per month, and refused once NEXUS_PAID_MONTHLY_BUDGET_USD is reached; GET /api/usage/spend reports the month's spend.

## V2.29 - OmniRoute and FreeLLMAPI gateways (completed)

- OmniRoute and FreeLLMAPI connect as OpenAI-compatible providers through NEXUS_OMNIROUTE_* and NEXUS_FREELLM_* settings, and their /v1/models lists are synced into the picker.
- Gateway endpoints follow the existing HTTPS-or-loopback rule for both chat and catalog sync; a configured default model works before the first sync.
- Gateways default to the free cost tier and can be marked paid so the paid-model gate applies.

## V2.30 - AirLLM sidecar (completed)

- scripts/nexus_airllm_server.py serves one AirLLM model through GET /v1/models and POST /v1/chat/completions, with heavy GPU dependencies isolated in requirements-airllm.txt.
- The sidecar binds to loopback by default, requires a bearer token for any other address, bounds request size and new tokens, serializes generation, and does not log prompts.
- NEXUS connects through NEXUS_AIRLLM_* settings as a tool-less local gateway whose model list is synced like other gateways.

## V2.31 - Chat-first interface (completed)

- The home page is a centered conversation with a welcome screen, suggestion cards, right-aligned user bubbles, and an auto-growing rounded composer with voice, send, and stop controls.
- Assistant replies render markdown (tables, lists, links, and code blocks with copy buttons) without raw HTML, loaded on demand to keep the initial bundle small.
- A searchable model picker groups ready, frontier, free, gateway, and local models with prices, context length, and the reason any model is unavailable.
- Tool pages move into a collapsible Workspace menu, and system metrics move to the Operations page, which lists core models and counts synced ones.

## V2.32 - Runtime and test reliability (completed)

- Background services start and stop through a FastAPI lifespan handler instead of the deprecated startup and shutdown events.
- The test suite runs against a temporary database and media folder created before the backend loads, so local data/nexus.db and any configured PostgreSQL database are never modified by tests.

## V2.33 - Public guest mode (completed)

- NEXUS_PUBLIC_MODE serves anonymous guests through HMAC-signed tokens; only chat, model, and the guest's own conversation routes exist, and every operator route returns 404 even with the owner token.
- Guest chat runs with no tools, no long-term memory, and a guardrail instruction; conversations are scoped to their guest and deleted after 30 idle days.
- Daily limits apply per guest, per IP, and for new sessions per IP; frontier models draw on the paid-model budget as a shared pool with a per-guest daily cap and fall back to the free default once it is spent.

## V2.34 - Guest experience and navigation polish (completed)

- On the public service the app starts a guest session automatically, shows only chat, hides operator tools, approvals, and system polling, and displays remaining daily messages plus a privacy notice.
- Conversations are grouped by date (Pinned, Today, Yesterday, Previous 7 and 30 days, Older), and bulk selection controls appear only in an explicit select mode.
- Assistant messages gain a copy action, guest suggestions fit a tool-less chat, and on small screens the sidebar becomes a slide-in drawer with a menu button.

## V2.35 - Public deployment (completed)

- docs/PUBLIC.md explains running the public chat as a separate Render service with its own database, keys, session secret, and frontier pool.
- Plain-language privacy and terms pages ship with the frontend and are linked from the guest chat.
- Public quota counters store keyed hashes instead of client addresses, and the container disables the web server access log.
