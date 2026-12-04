# Step 16 � Notes

## Live server

Not deployed in this environment; no live `/mcp` URL is available. No Cloudflare resources, screenshots, or client sessions were created.

## Local verification recorded in this run

- `npm run typecheck`: passed.
- Focused auth, authorization, client allowlist tests: 65 passed, 1 skipped.
- `test/security-hardening.node.test.ts`: 42 passed, 1 skipped.
- Events protocol: `test/events-protocol.node.test.ts` passes listing, poll scoping, subscription lifecycle, revoked-member authorization, and cross-tenant isolation. Combined focused run: 62 passed, 1 skipped across 3 files.
- `npm run typecheck` was rerun after Events protocol registration and passed.
- PostgreSQL/vector-backed checks and Cloudflare Workers tests were not verified here because the required local services are unavailable.

## External acceptance still pending

Deploy with the learner's Cloudflare resources, test in Claude and ChatGPT, capture genuine screenshots, and record the project defence. No tag, push, or submission was made.

## Reflection

Write the three reflection lines in your own words after completing the step; no learner reflection is supplied here.

## Verification update

- Registered the tenant-bound MCP Events methods, bulk order-import producer, post-commit outbox drain, and queue consumers with dead-letter routing. Queue consumers re-check current import membership/role before writes; imports require sealed confirmation.
- 
px wrangler types --include-runtime=false and 
px tsc --noEmit: passed (exit 0).
- Focused Events, order-import persistence/consumer/queue and security tests: 71 passed, 1 skipped across 7 files. PostgreSQL test DB/vector extension unavailable; DB integration remains blocked.

- Additional focused outbox/event/queue regression run: 10 passed across 3 files, including post-commit outbox draining.
