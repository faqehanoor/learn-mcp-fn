Live `/mcp` URL: **https://learn-mcp-step-12.faqehanoor022.workers.dev/mcp** (deployed 2026-12-07)

Verified unauthenticated: `GET /mcp` and `POST /mcp` → **401** with an OAuth `WWW-Authenticate` challenge; `/.well-known/oauth-protected-resource/mcp` → **200**; `/api/auth/ok` → **200**. Authenticated tool calls from Claude/ChatGPT are **not yet verified**; no screenshots yet.

Deployment record:
- Worker `learn-mcp-step-12`; D1 `learn-mcp-step-12-auth` (`f5a56329-b858-496e-bae0-59eaa1bc78cb`); auth migrations `0001`–`0002` applied remotely. **D1 total for the account: 9/10.**
- Hyperdrive `2f3244d8389349da928e17186809dab2`, caching **disabled**, connector role `stockroom_connector`. KV `learn-mcp-step-12-settings` (`ed728024f63b432c99f2635a85890e40`).
- Queues created: `learn-mcp-step-12-order-imports` (+ dead-letter `learn-mcp-step-12-order-imports-dlq`); consumer `max_batch_size` 10, `max_retries` 5; DLQ consumer `max_retries` 3. Deployed bindings confirm Producer + Consumer.
- Neon: project `cold-bonus-45797050`, branch **`step-12`** (`ep-blue-mud-bd528ebg`), database `neondb`; migrations `0001`–`0010` applied incl. `0010_order_imports`. Project branch count: **9** (see `neonctl branches list`).
- Secrets: `BETTER_AUTH_SECRET` (48 random chars), `BETTER_AUTH_URL`.
- Fix applied during deploy: `"migrations": [ { "tag": "step-12-v1", "new_sqlite_classes": [ "UserState" ] } ]` (free plan rejects `new_classes`, error 10097) and `"alias": { "zod/v4": "zod" }` (`ZodLazy`, code 10021).

# Step 12 — Queues

## What is in this step

This implementation adds queued order-import processing, durable import state, validation for CSV rows, and a dead-letter path for failed work. Queue messages carry the authenticated company and user context; the consumer re-checks membership before writing tenant-scoped data. The step carries forward the earlier auth, sales, widget and retrieval code.

## Local verification and deployment

Phase 2 local verification: `npm run typecheck` passed. The focused order-import suite passed 27 tests across 6 files. PostgreSQL-dependent checks were skipped because local PostgreSQL at `127.0.0.1:55432` was unavailable. The Wrangler config now declares the order-import queue and dead-letter consumer, but the external queues were not created, the SQL migration was not run, and Neon connectivity was not checked.

No deployment or live Claude/ChatGPT connection is claimed here. Deploy with your own Cloudflare and Neon accounts only after creating and verifying the required resources, then record the endpoint and client evidence.

## Reflection — complete in your own words

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
