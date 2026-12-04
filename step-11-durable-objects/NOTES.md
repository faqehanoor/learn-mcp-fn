Live `/mcp` URL: **Pending deployment.** No endpoint is claimed for this step.

# Step 11 — Durable Objects

## What is in this step

This implementation adds a `UserState` Durable Object for per-user draft state and rate limits. The object key includes both the verified company ID and user ID, so the same user identifier in two companies maps to separate objects. Draft mutations and rate-limit updates are serialized inside the object. The step also carries forward the tenant-scoped sales tools, auth, widgets and retrieval implementation from earlier steps.

## Local verification and deployment

No deployment or live Claude/ChatGPT connection is claimed here. Confirm the current local checks, add your own production endpoint above after deploying, and record screenshots and milestone defence evidence where required by `SUBMITTING.md`.

## Reflection — complete in your own words

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
