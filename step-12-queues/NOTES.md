Live `/mcp` URL: **Pending deployment.** No endpoint is claimed for this step.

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
