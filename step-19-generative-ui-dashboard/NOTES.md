# Step 19 implementation notes

Live MCP URL: **Pending deployment** — this repository contains no live Step 19 endpoint.

## Built

- Added ten intent routes in `src/dashboard-intents.ts`, connecting existing tenant-scoped tools, the shared monthly-sales-review skill, and five composable widgets: KPI card, table, chart, form, and report.
- Registered the KPI and report MCP App resources and made all five widget bundles HTML entrypoints for the existing `ui://` resource loader.
- KPI/chart/table/report widgets consume structured tool results when supplied; text rendering escapes untrusted values. Layouts use viewport-aware HTML and responsive grid/table/report styles.
- Expanded the monthly-sales-review skill with the ten intent patterns, tool choices, composition guidance, and tenant safety rules.
- Added `evals/dashboard-intents.json` with 20 prompt expectations (two for each intent) and a focused test that checks count and catalog references. The expectations are targets only; no Claude or ChatGPT results are claimed.

## Verification

- `npm.cmd run typecheck`: **FAIL (exit 1)**. Wrangler 4.169.0 generates environment bindings, then fails with `write EOF` while producing runtime types. Direct `workerd` validation exits `3221225781` on this Windows environment; the subsequent direct TypeScript check cannot resolve Workers runtime globals. This is an environment/runtime blocker, not a passing typecheck.
- `npx.cmd vitest run --config vitest.node.config.ts test/dashboard-intents.node.test.ts`: **PASS (exit 0)**, 1 test file / 3 tests. The test harness warned PostgreSQL was unavailable and skipped real-Postgres tests; this focused catalog test itself passed.
- `npm.cmd run build:widgets`: **PASS (exit 0)**. Five responsive, self-contained HTML widget resources built under `widgets/dist/`.

External deployment, live Claude/ChatGPT checks, screenshots, and client defence remain pending and are not represented as completed. The evaluation file records expected routes only; no model or client results are claimed.

## Retrospective

The intent map works best for questions with a clear fixed tool and data shape; composition lets a review combine totals, trends and supporting records without a fixed navigation tree. A fixed interface remains better for repeated operational work that needs stable controls and predictable scanning. Learner reflection in their own words remains to be completed after trying the flow in both clients.
