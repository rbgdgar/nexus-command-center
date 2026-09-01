# Anonymous recruiter demo

NEXUS keeps the production-style Render deployment bearer-token protected. The
public recruiter experience is separate and does not grant access to production
data, provider credentials, runner machines, or mutable API operations.

## Public surfaces

- Static walkthrough: https://rbgdgar.github.io/nexus-command-center-showcase/
- Showcase source and documentation: https://github.com/rbgdgar/nexus-command-center-showcase
- Optional full demo blueprint: `nexus-command-center-showcase/render.yaml`

The static walkthrough is the immediately available recruiter URL. It simulates
V2.21 selection and bulk-action previews entirely in the browser; no token or
backend request is involved.

The optional full demo uses `NEXUS_DEMO_MODE=true`, seeded fictional conversations,
no provider or runner secrets, no production database, and a middleware boundary
that rejects all API methods other than GET, HEAD, and OPTIONS. It must be
independently verified before being advertised as a live backend demo.
