# Notes

- Deployed Worker URL: `https://learn-mcp-step-21.learn-mcp-step-14.workers.dev/mcp` (latest Version ID `e1d748bd-c7f9-4334-a16f-b393ddc9d4b9`), on its own Neon branch `step-21-demo` (`br-frosty-rice-bearlgtq`) through Hyperdrive `learn-mcp-step-21-demo` (`fcc5490fdd6a4921bd4801b3eb199078`, caching off), D1 `learn-mcp-step-21-auth`.
- Client evidence: real screenshots are in this folder (see "Client evidence" below).
- Company name used for testing: the single Better Auth org in D1 (`Nkn6ZY2ngsvC7kfxaTetyMf3Qd2uOrv2`) is demo Alpha; `org-demo-beta` is a fictional second company. Note: Neon's `neondb_owner` has BYPASSRLS, so owner-side checks cannot prove RLS - use the connector role.
- Extras chosen (at least 2):
  - `reference-data-and-starter-prompts` (extra): `inventory://suppliers` and `inventory://catalog` read-only resources plus a `weekly_stock_check` starter prompt. Tenant-scoped via `forTenant` (no org/user input). Fallback: the same data is available through `list_inventory`/supplier tools for clients without resources/prompts support.
  - `weekly-reorder-review-skill` (extra): shared `weekly-reorder-review` skill plus a per-company `company-playbook` (reorder rules + approvers) stored as plain quoted data, admin-only `update_company_playbook`. Per-company content is private-cached; the company comes from the signed-in token only. Fallback: the weekly-stock-check prompt and tools still work without the Skills extension.

## Client evidence

Real captures from the connected MCP app.

### Claude

![Claude connector screenshot](claude.png)
![Claude connector screenshot](claude1.png)
![Claude connector screenshot](claude2.png)

### ChatGPT

![ChatGPT connector screenshot](chatgpt.png)
![ChatGPT connector screenshot](chatgpt1.png)
![ChatGPT connector screenshot](chatgpt2.png)

## Why omitted / trade-offs
- Durable Objects / Queues / Workflows / Tasks / live sync: not needed for the single-manager inventory core; would add bindings/cost/failure modes. The reorder form is a draft (never auto-sent); real send/approval workflow is a justified next extra.
- Payments: out of scope for this inventory product; would require Stripe secrets and billing UI.
- Generative UI beyond 4 widgets: kept to the required inventory views to stay within the small approved widget set.

## Security review
- Tenant identity comes only from the verified caller/token (`caller.orgId` / `tenant.ts`); no org/user IDs accepted as tool input.
- Business tables have forced RLS (`db/migrations/0006_row_level_security.sql`, `0012_inventory.sql`); tenant context set per transaction via `forTenant`.
- Secrets are not committed (`.dev.vars` git-ignored; secrets via `wrangler secret put`).
- Confirm-before-write: `create_purchase_order` / `receive_stock` / `adjust_stock` are drafts/explicit writes with confirmations in the UI flow; destructive admin actions remain role-gated.

## What still needs real-world verification (cannot be fabricated)
- Real Neon branch + Hyperdrive config (caching off) for step 21, then `npm run db:migrate` and deploy.
- Live Claude + ChatGPT connector screenshots are captured (see the files above); the demo video and defence video are still to record.
- Real client discovery/demo/acceptance notes in `CLIENT.md` and a real monthly price decision.
- Eval run output/screenshots after deploy (script exists: `npm run eval`).

## Practice answers (with AI help)
1. C  2. D  3. A  4. C  5. B  6. D  7. A  8. B  9. D  10. A

## Reflection (draft)
- Learned: shipping a capstone means proving the core loop (list low stock -> explain -> draft PO) plus tenant isolation, not adding features.
- Hardest: keeping identity tenant-scoped everywhere (tools/widgets/skills/resources) and making DB-backed tests skip cleanly when local Postgres isn't running.
- Next: deploy to a real step-21 Neon branch, run the eval, and collect real Claude/ChatGPT evidence + client acceptance.
