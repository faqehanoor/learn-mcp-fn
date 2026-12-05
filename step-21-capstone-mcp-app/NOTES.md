Live `/mcp` URL: **Pending deployment.** No live endpoint is claimed.

# Step 21 - Stockroom Inventory capstone notes

## Local implementation status

- The Step 21 Worker now exposes the inventory core only: inventory search, stock KPIs, suppliers, purchase-order history, reasoned stock adjustments, and draft purchase-order creation.
- Inventory tables are normalized across products, stock levels, suppliers, stock movements, purchase orders and their line items. Migration `0012_inventory.sql` forces row-level security and seeds two demo companies.
- Company identity is taken from the verified Better Auth caller. Inventory queries bind that company in a tenant transaction and also filter by `org_id`.
- The stock table, reorder form, purchase-order card and KPI dashboard are registered as MCP App resources. The reorder form loads the signed-in company's inventory and suppliers through MCP tools, then calls the server to create a draft.
- Step 21's runtime no longer registers the inherited sales, skills, billing or per-user Durable Object tools. Their copied source and numbered migrations remain in this working folder as legacy material; they are not selected extras for this inventory product.

## Architecture

```mermaid
flowchart LR
  Client[Claude / ChatGPT] -->|OAuth token + MCP /mcp| Worker[Cloudflare Worker]
  Worker --> Auth[Better Auth + D1 membership]
  Worker -->|verified company context| Router[Tenant router]
  Router -->|transaction + app.tenant_id| Neon[Neon + forced row-level security]
  Worker -->|tool result + ui resource| Widget[Inventory MCP App widgets]
  Widget -->|standard callServerTool| Worker
```

## Local setup

1. Use Node.js 24, then run `npm ci` from this folder.
2. Keep local-only OAuth and Postgres values in ignored `.dev.vars`; use disposable local services and never copy production credentials into this file.
3. Set the local D1 and Hyperdrive bindings in `wrangler.jsonc`, then apply D1 migrations with `npm run db:migrate:local` and the Neon migrations with `npm run db:migrate` against a disposable local database.
4. Run `npm run typecheck`, `npm test`, `npm run test:workers`, and `npm run build:widgets`; the database suite needs the isolated Postgres setup in `test/setup-postgres.mjs`.
5. Start `npm run dev` and connect a local MCP client. Deployment values and a public URL remain unset.

These steps describe the current inherited migration runner, which still applies the earlier numbered sales migrations before the inventory migration. Those tables are not exposed by the Step 21 MCP runtime and should be separated before production use.

## Three-minute demo plan (not recorded)

1. **0:00-0:30:** connect the client and ask for the inventory overview; show the KPI widget.
2. **0:30-1:05:** ask which products need reordering; show the stock table and low-stock list.
3. **1:05-2:10:** use the reorder form to create a draft for a listed supplier and product; show the confirmation and state clearly that no order was sent.
4. **2:10-2:40:** list purchase orders and show the saved draft and its line item.
5. **2:40-3:00:** explain that company identity comes from OAuth membership and that inventory rows are protected by tenant transactions and forced RLS.

Record this only after the app runs in a supported client; replace this plan with the actual demo link after recording.

## Extras and client need

No extras have been selected. The bootcamp brief gives possible distributor use cases, but there is no actual client discovery confirming which apply to this project or what cost is acceptable. Do not claim that billing, CSV stock-count imports, approval workflows, Tasks, Events, semantic search or enterprise databases are part of this product. Select extras only after a real client or classmate confirms the need, fallback and budget.

## Local verification

- `npm run typecheck`: passed. Wrangler emitted a log-file permission warning, but generated bindings and TypeScript checking completed with exit code 0.
- `npm run test -- test/inventory-tools.node.test.ts test/inventory-rls.node.test.ts`: 6 passed, 4 skipped. The RLS tests were skipped because local Postgres was unavailable (`ECONNREFUSED 127.0.0.1:55432`).
- `npm run build:widgets`: blocked here. esbuild cannot read an ancestor directory outside the permitted workspace and then cannot resolve the widget entry point; no successful widget build is claimed.
- `npm run test:workers`: blocked here. The Cloudflare test pool could not analyze the Worker entry point under the same esbuild filesystem restriction and failed to start workerd workers (`write EOF`).
- `.github/workflows/ci.yml` now defines Node 24 typecheck, widget build, Node/Postgres tests and Workers tests. It has not run in GitHub.

## External work still required

No D1 or Neon resources were provisioned, no migration was applied to a real account, and no deployment or client test was performed. Add the live URL only after a real deployment. Run the full database suite with disposable local Postgres, then test both target clients, capture genuine screenshots, record the demo and defence, complete CLIENT.md from an actual discovery conversation, and add real setup/cost/pricing details. A defensible monthly price cannot be set before a client scope and measured service costs exist.

## Reflection - complete in your own words

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
