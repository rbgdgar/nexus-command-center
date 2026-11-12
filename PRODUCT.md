# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Operator (owner):** Garret, using NEXUS daily as a personal AI command center on desktop and phone (installable PWA). Jobs: chat with many models, approve or reject tool actions, manage memory, projects, media, agents, automations, the paired local runner, and provider connections.
- **Public guest / evaluator:** recruiters and hiring managers reaching the separately deployed public guest chat (NEXUS_PUBLIC_MODE). They see chat only, with a daily message quota and a privacy notice, and judge the product's front-end craft within a minute or two.
- Both audiences carry equal weight (confirmed 2026-11-12).

## Product Purpose

A local-first personal AI operating layer: one chat-first surface over cloud and local models, with persistent conversations and memory, project retrieval, and tools that act only after explicit approval. Success: the operator gets work done fast and safely; a guest leaves convinced it was built by a senior front-end engineer.

## Positioning

Local-first and approval-gated by design. Every write or privileged action passes a human approval; destructive actions stay blocked; a paired local runner accepts only allow-listed actions. Model routing spans OpenRouter, Gemini, Groq, OpenAI-compatible gateways, OmniRoute, FreeLLMAPI, AirLLM and Ollama under a hard monthly spend cap.

## Operating Context

- Chat home: welcome screen, suggestion cards, streaming markdown replies, model picker (ready, frontier, free, gateway, local groups with price, context, unavailability reason), composer with voice, send, stop.
- Sidebar: conversations grouped by date (Pinned, Today, Yesterday, 7/30 days, Older), search, Active/Archive/Deleted, select mode; Workspace menu of tool pages.
- Tool pages: Projects, Memory, Media Studio, Research, Contacts, Agents, Orchestration, Intent routing, Automations, Local Runner, Operations, Activity/Audit, Integrations, Provider Connections, Voice Settings.
- Approvals drawer, command palette (Ctrl K), toasts/feedback provider.
- Public mode: chat only, remaining daily messages, privacy and terms pages.

## Capabilities and Constraints

- Stack: React 19 + Vite 8, react-router 8, TanStack Query, react-markdown + remark-gfm; plain CSS (App.css). No CSS framework.
- Markdown renders without raw HTML; markdown chunk loads on demand to keep the initial bundle small.
- Validation gate from AGENTS.md (oxlint + vite build + Python tests) must pass; one milestone per commit.
- Must not change backend behavior, safety boundaries, or API contracts.

## Brand Commitments

- Name: NEXUS (all caps), subtitle "Personal AI OS". Existing mark: frontend/public/nexus-icon.svg, favicon.svg.

- Visual direction pinned by the user on 2026-11-12, replacing the earlier metaphor-led designs: a bold, dark, modern tech look in the vein of Linear, Vercel, and Raycast. User feedback on the previous round: "Too plain / not bold enough", "Concept feels gimmicky", "Looks like it was behind time". No retro or physical-object metaphors.

## Evidence on Hand

- Real release history V1.7 to V2.35 in README.md and ROADMAP.md.
- No testimonials, user counts, or benchmarks exist; do not invent them.

## Product Principles

1. Safety is visible: approvals, blocked states, and spend limits are first-class UI, never hidden.
2. Chat first, tools one step away.
3. Honest status: show ready, blocked, or unconfigured states instead of pretending everything works.
4. Fast and light on every device, including the phone PWA.

## Accessibility & Inclusion

Keyboard-operable (command palette, composer shortcuts); readable contrast on long sessions; respects reduced motion.
