Live `/mcp` URL: **Pending deployment.** No endpoint is claimed for this step.

# Step 12 — Queues

## What is in this step

This implementation adds queued order-import processing, durable import state, validation for CSV rows, and a dead-letter path for failed work. Queue messages carry the authenticated company and user context; the consumer re-checks membership before writing tenant-scoped data. The step carries forward the earlier auth, sales, widget and retrieval code.

## Local verification and deployment

No deployment or live Claude/ChatGPT connection is claimed here. Confirm the current local checks, deploy with your own Cloudflare and Neon accounts, and record the resulting endpoint and evidence after you have tested it.

## Reflection — complete in your own words

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
