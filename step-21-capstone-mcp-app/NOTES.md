# Step 21 — Stockroom Inventory capstone notes

## Status

The local project skeleton was prepared from the Step 20 source/config by following the Step 21 copy prompt. This is not a finished Inventory implementation. The MCP server now registers initial inventory tools and four inventory widget resources. The copied sales implementation, SQL migrations, billing, and import sources still exist in this folder; they have not all been removed or adapted, and several are still registered. Do not deploy this partial capstone.

## Working architecture decision (not client discovery)

- Product: Stockroom Inventory, a multi-company inventory and purchasing MCP app.
- Identity: Better Auth organizations and roles; company and user come from the verified token and current membership check.
- Business data: Neon with tenant-scoped transactions and forced row-level security. Inventory products, stock movements, suppliers, and purchase orders need normalized tables.
- UI: intent-selected stock table, reorder form, purchase-order card, and KPI dashboard using standard MCP Apps widgets.
- Candidate extras: queued CSV stock-count import (useful for distributors with existing spreadsheets) and stock/purchase-order Events (useful for notifying users without repeated polling). Neither is implemented yet. Queue/event handlers and their tenant-envelope authorization still need implementation, with plain inventory tools as client-support fallbacks.
- Extras are a proposal only. Costs and client need have not been validated; no client interview has happened. Do not treat this as acceptance evidence.

## Not yet verified

- No D1 database, Neon branch, Hyperdrive, KV namespace, or Cloudflare IDs were created.
- No migration was applied, no client was contacted, no evaluation or deployment was run, and no screenshots/video/defence exist.
- Pricing and the first service to sell remain undecided pending actual cost data and client discovery.

## Reflection

Fill in after building and testing: what I learned; what was hard and how I got past it; what I will learn next on my own.
