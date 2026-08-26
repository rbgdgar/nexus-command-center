# NEXUS operations runbook

## Deployment

Render deploys `main` automatically from `render.yaml`. Confirm `/health`, `/ready`,
and `/api/config` after each deployment. Run the safe smoke test with:

```powershell
python scripts/smoke_deployment.py https://nexus-command-center-r3h8.onrender.com
```

Set `NEXUS_ACCESS_TOKEN` only in the process environment to include the authenticated
API check. The script never prints the token or private API response bodies.

## Secret rotation

1. Create the replacement credential at the provider.
2. Replace it in Render and the corresponding GitHub Actions secret.
3. Replace the ignored local value when local testing needs it.
4. Redeploy and run the smoke test.
5. Revoke the previous credential after the replacement passes.

Never commit `.env` files or paste secret values into issues, logs, or chat.

## Rollback

Select the last healthy deploy in Render and redeploy it. Do not rewrite Git history.
If the failure is source-related, revert the dedicated milestone commit, run the full
validation gate, and push the revert as a new commit.

## Diagnostics

Application events are emitted as redacted JSON to standard output. Use request IDs
to correlate failures. Export provider logs from the Render dashboard, then run the
local diagnostic bundle procedure without adding `logs/` to Git.

## Readiness semantics

`/health` confirms the process is alive. `/ready` checks database connectivity and
whether the selected model provider is configured. A failing readiness check returns
HTTP 503 so deployment systems do not mistake a partially configured service for a
working command center.
