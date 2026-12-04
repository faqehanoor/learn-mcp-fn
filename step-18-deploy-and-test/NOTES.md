# NOTES — Step 18

<!-- SKELETON. Placeholders only. Do NOT invent results. No deploy has been performed; no live URL exists yet. -->

## Live /mcp URL

- **Live MCP endpoint:** `https://<your-host>/mcp`  <!-- PLACEHOLDER. Fill in after a real `wrangler deploy`. No live URL has been created. -->
- Environment: `production` (custom domain placeholder `https://mcp.learn-mcp-step-18.example.com/mcp`; no real domain attached).
- Auth: OAuth (Better Auth); connect from claude.ai / Claude Desktop / ChatGPT. Staging URL: `https://learn-mcp-step-18-staging.example.workers.dev/mcp` <!-- PLACEHOLDER -->.

## Project defence

- **Project defence link:** `https://<your-defence-url>`  <!-- PLACEHOLDER. Add the recorded defence link later. NOT created here; no defence recorded. -->

## Deployment honesty

- No Cloudflare deploy was performed (no Cloudflare credentials); no CI workflow was executed; no live URL, no CI results, no screenshots, no eval runs are claimed. `npm run typecheck` was run locally (see report). Placeholders `REPLACE_WITH_YOUR_*` remain.
- Secrets: see `SECRETS.md`; `.dev.vars.example` placeholders only; nothing secret committed. Per-env secrets documented.
- Wrangler envs: dev (top-level), `env.staging`, `env.production`; own D1/Hyperdrive(Neon branch)/KV/DO/Queues+DLQ/Workflow per env; no tenant data shared.
- Durable Object + Queues + Workflow bound; order-import + Step-15 events queues; `GenerateSalesReport`. `registerOrderImportTools`, the tenant-scoped Neon store/writer, the order-import Queue consumer/DLQ path, and the Step-15 Events protocol/Queue consumer are now wired into `src/index.ts`. Local focused checks passed (Events + import/queue tests: 29 passed); typecheck passed. PostgreSQL-backed suites still require `TEST_CONNECTOR_URL` and the vector extension.

## Reflection (placeholders — do NOT invent; fill in your own words)

### What worked

<!-- TODO: your reflection. Leave blank; do not fabricate. -->

### What broke / what was hard

<!-- TODO: your reflection. Leave blank; do not fabricate. -->

### What I would change next time

<!-- TODO: your reflection. Leave blank; do not fabricate. -->

### What I learned about multi-tenancy / deployment / CI

<!-- TODO: your reflection. Leave blank; do not fabricate. -->

### Evidence links

<!-- TODO: paste real links (CI run, deploy log, eval results, traces) after they exist. Nothing here yet. -->
