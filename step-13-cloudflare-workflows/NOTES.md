Live `/mcp` URL: **https://learn-mcp-step-13.faqehanoor022.workers.dev/mcp** (deployed 2026-12-07)

Verified unauthenticated: `GET /mcp` and `POST /mcp` → **401** with an OAuth `WWW-Authenticate` challenge; `/.well-known/oauth-protected-resource/mcp` → **200**; `/api/auth/ok` → **200**. Authenticated tool calls from Claude/ChatGPT are **not yet verified**; no screenshots yet.

Deployment record:
- Worker `learn-mcp-step-13`; D1 `learn-mcp-step-13-auth` (`15aa2622-97b1-49e7-9108-45d528f871ae`); auth migrations `0001`–`0002` applied remotely. **D1 total for the account: 10/10** — stop before step 14 and decide the D1 quota.
- Hyperdrive `6c99998982604aa5951f8232fdf4f720`, caching **disabled**, connector role `stockroom_connector`. KV `learn-mcp-step-13-settings` (`f9fc482f96d446818e3a40f6216df0e2`).
- Workflow `learn-mcp-step-13-generate-sales-report`, binding `REPORT_WORKFLOW`, class `GenerateSalesReport`. **Fix applied:** `export { GenerateSalesReport } from "./workflows/generate-sales-report.js";` in `src/index.ts`; real deploy failed pre-upload otherwise ("not exported in your entrypoint file").
- Neon: project `cold-bonus-45797050`, branch **`step-13`** (`br-fancy-unit-bd4rl6li`, created from `step-12`), database `neondb`; migrations `0001`–`0010` applied incl. `0010_reports`. Project branch count: **10** (see `neonctl branches list`).
- Secrets: `BETTER_AUTH_SECRET` (48 random chars), `BETTER_AUTH_URL`.
- Fix applied during deploy: `"migrations": [ { "tag": "step-13-v1", "new_sqlite_classes": [ "UserState" ] } ]` (free plan rejects `new_classes`, error 10097) and `"alias": { "zod/v4": "zod" }` (`ZodLazy`, code 10021).

# Step 13 — Cloudflare Workflows

## What is in this step

This implementation adds a durable workflow for long-running sales report work, with persisted progress and retry behavior. Workflow and database operations use the company from verified auth context and tenant-scoped database access. The step carries forward earlier auth, sales, queue, widget and retrieval code.

## Local verification and deployment

No deployment or live Claude/ChatGPT connection is claimed here. Run the workflow checks with your configured local services, deploy with your own accounts, and record only results you observe.

## Reflection — complete in your own words

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
