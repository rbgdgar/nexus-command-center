# NEXUS model providers

NEXUS uses a cost-aware catalog and defaults to providers that can operate without
API usage charges. Free tiers have quotas, rate limits, availability constraints,
and provider data-use terms; they are not unlimited production capacity.

| Provider | Default model | Cost policy | Configuration |
| --- | --- | --- | --- |
| Gemini | `gemini-3.7-flash` | Free tier | `NEXUS_GEMINI_API_KEY` |
| OpenRouter | `openrouter/free` | Free router | `NEXUS_OPENROUTER_API_KEY` |
| Groq | `openai/gpt-oss-120b` | Free plan | `NEXUS_GROQ_API_KEY` |
| Ollama | `qwen3:4b` | Local compute | Local Ollama service |
| OpenAI | `gpt-5.6-luna` | Paid | API key plus `NEXUS_ALLOW_PAID_MODELS=true` |
| Compatible API | Operator-selected | Unknown by default | Base URL, one or more models, and optional key |

A compatible endpoint lists one model through `NEXUS_COMPATIBLE_MODEL_NAME`. To offer several models from the
same endpoint, add the others to `NEXUS_COMPATIBLE_EXTRA_MODELS` as a comma-separated list; each appears in the
model picker as "<model> via <label>" with the endpoint's cost tier.

The V2.2 operations matrix distinguishes `ready`, `setup_required`, and `blocked`
models. It checks Ollama's installed-model inventory instead of assuming that every
catalog entry is already downloaded. The local catalog includes Qwen 3.8 27B, but
keeps `qwen3:4b` as the practical default for the current 15.3 GB workstation: the
27B artifact alone is about 18 GB before runtime overhead. Qwen 3.8 Flash-Next is
listed for visibility but its available 113 GB MLX build is not suitable for this
Windows host.

The UI disables providers that are not configured and paid models that are not
explicitly allowed. Default requests may fall back only to configured and allowed
providers. Choosing a model explicitly disables fallback so the requested model is
never silently replaced.

## Manual Provider Connections

The authenticated Provider Connections page accepts keys for Gemini, OpenRouter,
Groq, OpenAI, Pollinations, and a compatible API. Connect performs a read-only
provider request before activating a credential. NEXUS never returns key values,
stores them in browser storage, includes them in audit arguments, or logs provider
response bodies.

Set `NEXUS_ACCESS_TOKEN` to enable connection writes. Without
`NEXUS_PROVIDER_SECRET_ENCRYPTION_KEY`, verified keys remain in server memory and
are visibly labeled `session`; they disappear on restart. With a stable Fernet
key, credentials are encrypted before SQLite/PostgreSQL storage and labeled
`encrypted`. Generate the key once and place it only in the deployment secret manager:

```powershell
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Known providers use fixed HTTPS endpoints. A compatible endpoint must be loopback
or its hostname must appear in the comma-separated `NEXUS_PROVIDER_ALLOWED_HOSTS`
setting, preventing the UI from becoming an unrestricted server-side request proxy.
OpenAI keys may be connected and verified while paid model/media execution remains
blocked unless `NEXUS_ALLOW_PAID_MODELS=true` is deliberately enabled.

Current source references:

- Gemini models and pricing: <https://ai.google.dev/gemini-api/docs/models> and
  <https://ai.google.dev/gemini-api/docs/pricing>
- OpenRouter free router: <https://openrouter.ai/docs/cookbook/get-started/free-models-router-playground>
- Groq free-plan limits: <https://console.groq.com/docs/rate-limits>
- OpenAI model catalog: <https://developers.openai.com/api/docs/models>
- Ollama Qwen 3.8 tags: <https://ollama.com/library/qwen3.8/tags>
- Ollama Qwen 3.8 Flash-Next: <https://ollama.com/library/qwen3.8-flash-next>

Model availability changes independently of NEXUS. Update the checked-in catalog,
tests, and documentation together when providers deprecate or replace model IDs.

## Synced OpenRouter catalog (V2.28)

NEXUS syncs OpenRouter's public model list at startup and on `POST /api/models/sync`,
caches it in the database, and adds every text model to the picker with its context
length and per-million-token prices. Models with missing or variable pricing are
skipped. `:free` and zero-priced models work immediately with an OpenRouter key.
Paid models, including frontier models from Anthropic, OpenAI, Google, xAI,
DeepSeek, and Moonshot, stay blocked until `NEXUS_ALLOW_PAID_MODELS=true`, and every
paid call is metered against `NEXUS_PAID_MONTHLY_BUDGET_USD` (default `5`). NEXUS
records OpenRouter's reported cost (or token usage times catalog price) per call and
refuses further paid calls once the month's total reaches the cap. Check spend with
`GET /api/usage/spend`.

## Self-hosted gateways: OmniRoute and FreeLLMAPI (V2.29)

Both run on your machine and expose one OpenAI-compatible endpoint in front of many
providers. NEXUS connects to them like any other model and syncs their `/v1/models`
list into the picker (startup, or `POST /api/models/sync`).

| Gateway | Project | Default endpoint | NEXUS settings |
| --- | --- | --- | --- |
| OmniRoute | https://github.com/diegosouzapw/OmniRoute | `http://localhost:20128/v1` | `NEXUS_OMNIROUTE_BASE_URL`, `NEXUS_OMNIROUTE_API_KEY` |
| FreeLLMAPI | https://github.com/tashfeenahmed/freellmapi | `http://localhost:3001/v1` | `NEXUS_FREELLM_BASE_URL`, `NEXUS_FREELLM_API_KEY` |

1. Install and start the gateway by following its README, and add your provider keys
   in the gateway itself (NEXUS never sees them).
2. Set its base URL (and gateway API key, if it issues one) in `.env`, restart NEXUS,
   and pick a model from the synced list. `*_DEFAULT_MODEL` makes a model usable
   before the first sync.

Safety notes: gateway URLs must be HTTPS or loopback HTTP, the same rule as every
other model endpoint. Gateway models are treated as free by default; set
`NEXUS_<GATEWAY>_COST_TIER=paid` if the gateway routes to billed providers so the
paid-model gate applies (gateway billing is not metered by NEXUS's spend cap). Every
prompt you send passes through the gateway and its upstream providers, so review each
provider's data and free-tier terms before routing private material.

## AirLLM sidecar (V2.30)

[AirLLM](https://github.com/lyogavin/airllm) runs very large open models on small GPUs
by loading one layer at a time. It is a Python library, so NEXUS ships a small
OpenAI-compatible sidecar, `scripts/nexus_airllm_server.py`, that you run on a machine
with an NVIDIA (CUDA) or Apple Silicon GPU. It is slow by design (it streams weights
from disk for every token) and is not useful on CPU-only or integrated-GPU machines.

On the GPU machine:

```powershell
pip install -r requirements-airllm.txt   # choose the torch build for your CUDA version
python scripts/nexus_airllm_server.py --model <huggingface-model-id> --compression 4bit
```

Then set `NEXUS_AIRLLM_BASE_URL=http://localhost:8765/v1` for NEXUS on the same machine.
The sidecar listens on 127.0.0.1 by default and refuses other addresses unless
`NEXUS_AIRLLM_TOKEN` is set; NEXUS still requires HTTPS for non-loopback model URLs,
so expose a remote sidecar only through an HTTPS reverse proxy or tunnel and set
`NEXUS_AIRLLM_API_KEY` to the same token. AirLLM models run without tools, generate
one request at a time, cap replies at 1,024 new tokens, and do not log prompts.

