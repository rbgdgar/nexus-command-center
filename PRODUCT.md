# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Repositioned on 2026-11-14 from a personal AI OS to an AI operations layer a business runs on. All four audiences are in scope; they arrive in milestones.

- **Owner-operator (now):** Garret, running his own business through NEXUS daily on desktop and phone (installable PWA). Jobs: read the morning briefing, clear approvals, delegate work to chat and agents, watch automations, spend, the paired local runner, and provider connections.
- **Team members (next milestone):** a small team signing in with their own accounts and roles, sharing conversations, projects and the approval queue. Requires user accounts and roles in the backend.
- **Customer businesses (later milestone):** other businesses buying NEXUS, each in an isolated workspace with its own data, connections, and billing.
- **Public guest / evaluator:** recruiters and prospects on the separately deployed public guest chat (NEXUS_PUBLIC_MODE): chat only, a daily message quota, privacy notice. They judge the craft within a minute or two.

## Product Purpose

An AI operations layer for running a business: one place where models, memory, projects, agents, automations and a local runner do the work, and a human approves every write. Success: the operator opens NEXUS, sees in seconds what needs them and what ran without them, and gets back to work; a guest leaves convinced this is a real product a business could run on.

## Positioning

Local-first and approval-gated by design. Every write or privileged action passes a human approval; destructive actions stay blocked; a paired local runner accepts only allow-listed actions. Model routing spans OpenRouter, Gemini, Groq, OpenAI-compatible gateways, OmniRoute, FreeLLMAPI, AirLLM and Ollama under a hard monthly spend cap.

## Operating Context

- Home is the **Briefing**: what needs the operator (approvals waiting, failed automations, blocked providers), what ran without them (recent activity, automation runs), and the money (spend against the monthly cap). Chat is one keystroke away from it.
- Chat: streaming markdown replies, model picker (ready, frontier, free, gateway, local groups with price, context, unavailability reason), composer with voice, send, stop, tool chips with approval state.
- Conversations: grouped by date (Pinned, Today, Yesterday, 7/30 days, Older), search, Active/Archive/Deleted, select mode.
- Tool pages: Projects, Memory, Media Studio, Research, Contacts, Agents, Orchestration, Intent routing, Automations, Local Runner, Operations, Activity/Audit, Integrations, Provider Connections, Voice Settings.
- Approvals queue, command palette (Ctrl K), toasts/feedback provider.
- Public mode: chat only, remaining daily messages, privacy and terms pages.

## Capabilities and Constraints

- Stack: React 19 + Vite 8, react-router 8, TanStack Query, react-markdown + remark-gfm; plain CSS. No CSS framework. FastAPI backend with SQLite.
- Markdown renders without raw HTML; markdown chunk loads on demand to keep the initial bundle small.
- Validation gate from AGENTS.md (oxlint + vite build + Python tests) must pass; one milestone per commit.
- Backend may gain endpoints the product needs (e.g. a briefing summary), but safety invariants in AGENTS.md never loosen and existing API contracts stay compatible.

## Brand Commitments

- Name: NEXUS (all caps). The subtitle "Personal AI OS" is retired with the repositioning.
- Visual direction, decided 2026-11-16: the Data-Dense Dashboard system in `DESIGN.md` (navy and amber, Fira Sans and Fira Code), generated with the ui-ux-pro-max skill. It replaced Grid Specimen (2026-11-15), which replaced the dark Linear/Vercel/Raycast build the user called "AI-slop". Standing feedback still applies: not plain, not gimmicky, not dated; no retro or physical-object metaphors; nothing that reads as a generic AI chat clone (glow behind a "What can I help with?" heading over prompt cards).

## Evidence on Hand

- Real release history V1.7 to V2.35 in README.md and ROADMAP.md.
- No testimonials, user counts, customers, or benchmarks exist; do not invent them.

## Product Principles

1. Safety is visible: approvals, blocked states, and spend limits are first-class UI, never hidden.
2. Briefing first, chat one keystroke away, tools one step away.
3. Honest status: show ready, blocked, or unconfigured states instead of pretending everything works.
4. Fast and light on every device, including the phone PWA.

## Accessibility & Inclusion

Keyboard-operable (command palette, composer shortcuts); readable contrast on long sessions; respects reduced motion.
