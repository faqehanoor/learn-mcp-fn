# Step 05 Notes — Relational Databases & Normal Forms

## Live Server URL
https://learn-mcp-step-05.faqehanoor022.workers.dev/mcp

> Schema below is taken from the actual migration source `db/migrations/0001..0005`; recorded local evidence exists (`evidence/migrations.log`, `evidence/schema-verify.log`). **Not** independently re-verified in this cleanup; Neon branch identity / actual Neon target **not verified**; "deployed" claims are not independently confirmed.

## 1NF (First Normal Form)
**Rule:** each cell holds one value; no repeating groups; one row per fact.

- `staging.flat_sales` (0001) is the messy-spreadsheet **table shape**, NOT 1NF-clean by design: **no primary key**, one row per order line, repeats `customer_*` on every line, repeats `product_*`, `category`, `product_price`, `unit_price`. The committed migration `0001` creates it **EMPTY**; `0005` seeds exactly two `org-demo` rows; **no committed migration inserts a year of data, "`A; B`" multi-product cells, or anomaly data**, and actual Neon contents are not verified. `staging.flat_sales` has **no unique constraint**. (`compare_designs` reports anomalies only if such data exists.)
- `order_items_1nf` (0002) is the 1NF intermediate **shape**: one value per cell, no repeating groups; `CHECK (quantity > 0)`; `PRIMARY KEY (org_id, order_id, line_no)`. **Migration `0002` creates `order_items_1nf` EMPTY; no committed migration inserts or splits data into it; it is not populated, not used by any tool, not exposed by `describe_schema`, and not in the app.** (Conceptually 1NF splits multi-product cells; repeating customer/product *across* rows is still fine at this stage; removing it is 2NF/3NF.)

## 2NF (Second Normal Form)
**Rule:** in a table with a composite key, every non-key column depends on the **whole** key, not part of it.

- `order_items_1nf` is composite-keyed `(org_id, order_id, line_no)` but `customer_name/email/city` depend on `order_id` (not `line_no`) and `product_name/category/product_price` depend on `product`, not `(order_id,line_no)`. Fix in 0003:
- `customers(org_id, customer_id, name, email, city)` — customer facts keyed by `(org_id,customer_id)`, stored once. `UNIQUE(org_id,email)`.
- `categories(org_id, category_id, name)`, `UNIQUE(org_id,name)`.
- `products(org_id, product_id, name, category_id, unit_price)`, `UNIQUE(org_id,name)`, `CHECK(unit_price>=0)`, `FK(org_id,category_id)->categories(org_id,category_id)`.
- `orders(org_id, order_id, customer_id, ordered_at)`, `FK(org_id,customer_id)->customers(org_id,customer_id)`.
- `order_items` after 3NF (0004) keeps only line facts keyed on the whole `(org_id, order_id, line_no)`.

## 3NF (Third Normal Form)
**Rule:** no non-key column depends on another non-key column; each fact is stored once, in the table it describes.

- Customer city/email/name live only in `customers`. Product name/category/list-price live only in `products` + `categories`. Order facts live only in `orders`. No transitive dependencies.
- **`order_items.unit_price` is a deliberate copy** of the price *charged* on the sale; it intentionally breaks 3NF so history doesn't change when `products.unit_price` (today's list price) changes. `quantity * order_items.unit_price` = revenue. `CHECK(quantity>0)`, `CHECK(unit_price>=0)`.
- **Tenant `org_id`:** every normalized table includes `org_id NOT NULL`, `org_id` in every `PRIMARY KEY`, and `org_id` in every `FOREIGN KEY`. Composite keys e.g. `PK(org_id,customer_id)`, `PK(org_id,order_id)`, `PK(org_id,order_id,line_no)`, `PK(org_id,product_id)`, `PK(org_id,category_id)`. FKs include `org_id`, e.g. `FK(org_id,order_id)->orders(org_id,order_id)`, `FK(org_id,product_id)->products(org_id,product_id)`, so no row can reference another company's row. `org_id` comes from the **verified token** (Step 04 `org_id` + per-request `member` re-check); it is never a tool argument. Tools run fixed, parameterized SQL scoped `WHERE org_id=$1`.

## Numbered migrations (recorded local evidence; not re-verified in this cleanup; actual Neon target not verified)
- `db/migrations/0001_staging_flat_sales.sql` — `staging.flat_sales` (empty).
- `db/migrations/0002_1nf_order_items.sql` — 1NF `order_items_1nf` (empty; not populated; not used).
- `db/migrations/0003_2nf_customers_products.sql` — `customers`,`categories`,`products`.
- `db/migrations/0004_3nf_orders_order_items.sql` — `orders`,`order_items`, indexes.
- `db/migrations/0005_seed_demo.sql` — disposable `org-demo` seed + `staging.flat_sales`. **`ON CONFLICT DO NOTHING` issue:** `staging.flat_sales` has **no unique constraint/PK**; `ON CONFLICT DO NOTHING` without a matching conflict target has no unique constraint to conflict on, so it **cannot prevent duplicate staging rows** if re-run. Once-only application is protected only by `schema_migrations`, not by `ON CONFLICT`. **No uniqueness rule invented; migration history not changed.** (`customers`, `categories`, `products`, `orders`, `order_items` have PKs/uniques, so `ON CONFLICT DO NOTHING` on those has a target.)
- Runner `db/migrate.mjs` (`npm run db:migrate`, `DATABASE_URL` env, never printed; `schema_migrations`; `BEGIN/COMMIT/ROLLBACK`; `pg` `Client.on('error')` + `redact()`; never logs `err.query`/`err.parameters`/`connectionString`; not run in this cleanup). Recorded local evidence `evidence/migrations.log`, `evidence/schema-verify.log`, `evidence/node-tests-phase2.log`, `evidence/node-tests-phase3.log`. **Evidence tracking:** `*.log` is gitignored; `evidence/*.log` are **untracked, not committed**; only `evidence/removed-step04-kv-notes/*` are tracked. Recorded evidence is not independently re-verified and not live-runtime evidence; actual Neon target/branch not verified.

## Mermaid ER diagram (3NF; org_id in every key/FK)
```mermaid
erDiagram
  CUSTOMERS ||--o{ ORDERS : places
  CATEGORIES ||--o{ PRODUCTS : contains
  PRODUCTS ||--o{ ORDER_ITEMS : sold
  ORDERS ||--|{ ORDER_ITEMS : has

  CUSTOMERS {
    text org_id PK
    text customer_id PK
    text name
    text email UK
    text city
  }
  CATEGORIES {
    text org_id PK
    text category_id PK
    text name UK
  }
  PRODUCTS {
    text org_id PK
    text product_id PK
    text name UK
    text category_id FK
    numeric unit_price
  }
  ORDERS {
    text org_id PK
    text order_id PK
    text customer_id FK
    timestamptz ordered_at
  }
  ORDER_ITEMS {
    text org_id PK
    text order_id PK,FK
    int line_no PK
    text product_id FK
    int quantity
    numeric unit_price "sale-price snapshot, intentional copy"
  }
```
(`staging.flat_sales` + `order_items_1nf` are pre-3NF working tables, not in the 3NF diagram.)

## Read-only MCP tools (actually registered)
`describe_schema`, `answer_business_question` (10 fixed parameterized org-scoped questions; `from`/`to` strict valid calendar dates in `YYYY-MM-DD`, optional, still bound `$2::date`/`$3::date`; SQL + tenant scoping unchanged), `compare_designs`; `readOnlyHint`, no arbitrary SQL, no org/user inputs; `withCompanyDb` `BEGIN READ ONLY`; `pg` `Client.on('error')` with `redact()`. `list_company_members` retained. Step04 KV-notes removed; `NOTES` KV removed; `AUTH_DB` + auth preserved. `compare_designs` actual behavior: comparison enum `["customer_details"]` only (`z.enum`, default `customer_details`); org-scoped `LIMIT 25`; fixed SQL. It does NOT run "the same question" against both designs. `flat` = caller-org `staging.flat_sales` rows grouped by `lower(trim(customer_email))`, `string_agg(DISTINCT customer_name/customer_city,' | ')`, `count(DISTINCT order_id)`, `HAVING count(DISTINCT customer_name)>1 OR count(DISTINCT customer_city)>1`; `normalized` = caller-org `customers` (`email,name,city`). Finding reflects whether any customer has >1 name/city in the flat file. Recorded `evidence/node-tests-phase3.log`. (Full Cloudflare Vitest runner / `npm test` evidence pending; no live Neon/deploy verified in this cleanup.)

## Deployment status (NOT complete; claims not independently verified in this cleanup)
- ⚠️ D1 `AUTH_DB` `learn-mcp-step-05-auth` + D1 `migrations/0001..0002` applied — **recorded claim; not re-verified; no `wrangler` run here.**
- ⚠️ Neon branch `step-05` + migrations 0001-0005 — **recorded claim; Neon branch identity NOT verified; no Neon contact; no migration run.**
- ⚠️ Wrangler secrets `BETTER_AUTH_SECRET`, `DATABASE_URL` (names only; **no values**) — **recorded claim; deployed secrets NOT verified; `.dev.vars` not read for values.**
- ⚠️ Deployed `/mcp` URL `https://learn-mcp-step-05.faqehanoor022.workers.dev/mcp` — **recorded claim; live MCP NOT verified; not contacted.**
- ✅ Source-level read-only tools `describe_schema`, `answer_business_question`, `compare_designs` (+ `list_company_members`); fixed parameterized org-scoped SQL; `BEGIN READ ONLY`.
- 📸 Pending: screenshots `claude.png` + `chatgpt.png`. Currently untracked `claude.jpeg` + `chatgpt1.jpeg`; **not a substitute; no screenshot created; content/privacy not checked.**
- 📋 Pending: `npm test` (Workers runtime) evidence; live Neon + Cloudflare + live MCP verification; Git tag `step-05-done` + submission. **Step 05 NOT complete.**

---
**Reflection:**
- **What I learned:** Database normalization is a systematic process that removes update, insert, and delete anomalies by storing each fact once. The progression from 1NF (atomic values) to 2NF (no partial dependencies) to 3NF (no transitive dependencies) systematically eliminates data redundancy. Including org_id in every primary key and foreign key enforces tenant isolation at the database schema level. Read-only tools with fixed, parameterized SQL prevent SQL injection while giving the model safe access to business data.

- **What was hard / how I got past it:** Understanding when to intentionally break 3NF was initially confusing. The unit_price on order_items seemed wrong until I realized it captures the sale price at a specific moment in time—it's not a redundant copy of the product's current price, but a historical fact about what was charged. I also had to work through pg client configuration quirks and ensure error listeners were attached to prevent unhandled connection errors.

- **What I'll learn next on my own:** Step 06 covers Hyperdrive for connection pooling, write operations with proper transactions, and row-level security (RLS) policies. I want to understand how RLS policies work at the PostgreSQL level and how they interact with the org_id-based tenant isolation. I also want to explore Neon's branching workflow for safely testing schema changes before applying them to production.
