# Public NEXUS chat

NEXUS can run as a free, no-sign-up public chat. The public service is a **separate
deployment** from your private NEXUS: it uses the same code with
`NEXUS_PUBLIC_MODE=true`, its own database, and its own API keys, so a problem on the
public side can never reach your private conversations, memory, runner, or tools.

## What visitors get

- Open the site and chat immediately. The browser receives a random, signed guest token
  kept in local storage; there are no accounts, cookies, or analytics.
- Every model that is ready on the service: Gemini, OpenRouter free models, and, if you
  enable them, frontier models from a shared monthly pool.
- Private history per guest, deleted after 30 days without activity.
- Daily fair-use limits per guest and per network address.

## What visitors never get

Public mode is enforced on the server, not just hidden in the UI:

- Only these API routes exist: config, models, guest session and usage, streaming chat,
  and the guest's own conversations. Every other route returns 404, even with an access
  token.
- Chat runs with no tools, no file or project access, no long-term memory, and an
  instruction not to claim it can take actions.
- Automations, MCP connectors, and the local runner are not started.

## Deploy on Render

Use the existing demo service (`nexus-command-center-demo`) or create a new Free Docker
web service from this repository's `main` branch, then set these environment variables
in the Render dashboard:

| Variable | Value |
| --- | --- |
| `NEXUS_PUBLIC_MODE` | `true` |
| `NEXUS_DEMO_MODE` | `false` |
| `NEXUS_SERVE_FRONTEND` | `true` |
| `NEXUS_PUBLIC_SESSION_SECRET` | A long random value (see below). Keep it stable: changing it signs everyone out of their history. |
| `NEXUS_DATABASE_URL` | A **separate** Neon database or branch, never the private one. |
| `NEXUS_MODEL_PROVIDER` | `gemini` |
| `NEXUS_GEMINI_API_KEY` | Ideally a separate key from your private service. |
| `NEXUS_OPENROUTER_API_KEY` | Optional: adds OpenRouter free models (and frontier models if enabled). |
| `NEXUS_ALLOW_PAID_MODELS` | `true` only if you want a frontier pool. |
| `NEXUS_PAID_MONTHLY_BUDGET_USD` | The pool size, for example `5`. When it is spent, frontier requests fall back to the free default model. |

Generate the session secret once:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Optional limits (defaults shown): `NEXUS_PUBLIC_GUEST_DAILY_MESSAGES=60`,
`NEXUS_PUBLIC_GUEST_DAILY_PAID_MESSAGES=10`, `NEXUS_PUBLIC_IP_DAILY_MESSAGES=300`,
`NEXUS_PUBLIC_IP_DAILY_SESSIONS=20`, `NEXUS_PUBLIC_MAX_MESSAGE_CHARS=4000`,
`NEXUS_PUBLIC_GUEST_RETENTION_DAYS=30`.

After deploying, `GET /api/config` should report `"public_mode": true` and
`"authentication_required": false`, and `GET /api/tools` should return 404.

## Capacity and cost

- OpenRouter free models allow roughly 50 requests per day per account without
  purchased credits (about 1,000 per day after a one-time $10 credit purchase), and
  Gemini's free tier has per-minute limits. All visitors share these quotas.
- Render Free services sleep when idle (about a minute to wake) and have little memory,
  which suits light public use.
- The frontier pool is a hard monthly cap on paid model spend, plus a per-guest daily
  frontier limit so one visitor cannot drain it.

## Privacy and terms

`/privacy.html` and `/terms.html` ship with the frontend and are linked from the chat.
They are plain-language drafts: review and adapt them for where you operate before
promoting the service. Visitor network addresses are stored only as keyed hashes in
daily counters that are pruned after about a week. The container disables the web
server's access log, and NEXUS's own request log records method, path, status, and
timing, never message content or client addresses. Your hosting provider may keep its
own edge logs under its terms.
