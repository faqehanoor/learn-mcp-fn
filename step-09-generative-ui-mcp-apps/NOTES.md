# Step 09 Notes - Generative UI (MCP Apps React widgets)

## Live Server URL

**Deployed 2026-12-07:** `https://learn-mcp-step-09.faqehanoor022.workers.dev/mcp`

Verified unauthenticated: `GET /mcp` → **401** with `WWW-Authenticate: Bearer resource_metadata="…/.well-known/oauth-protected-resource/mcp"`; that metadata → **200**; `/api/auth/ok` → **200**. `/sign-in` → **404** (that page was added in step 07, not step 09). Authenticated tool calls from Claude/ChatGPT are **not yet verified**; no screenshots yet.

Deployment record:
- Worker `learn-mcp-step-09`; D1 `learn-mcp-step-09-auth` (`57c4d788-cbd5-4b54-a9b2-9cb00847c0a4`), auth migrations already applied remotely.
- Hyperdrive `cc5c80280bbc49f1b96157e8724ff756`, caching **disabled**, connector role `stockroom_connector` (`bypassrls=false`).
- Neon: project `cold-bonus-45797050`, branch **`step-09`** (`ep-crimson-truth-bd62n59c`), database `neondb`; migrations `0001`–`0008` applied, pgvector `0.8.7` present.
- Secrets: `BETTER_AUTH_SECRET` (48 random chars), `BETTER_AUTH_URL`.
- Build note: a stale `dist/` + `.wrangler/deploy/config.json` deploys placeholder ids. Delete both, run `npm.cmd run build`, confirm the new `dist/learn_mcp_step_09/wrangler.json` has no `REPLACE_WITH`, then `wrangler deploy`.

Deploy order (only after approval): `npm.cmd run build` then `wrangler deploy`, or `npm.cmd run deploy` (= `npm run build && wrangler deploy`). Widgets require `npm.cmd run build:widgets`. No secrets in this file.

## What I built

**React** MCP Apps widgets served as `ui://` resources via `@modelcontextprotocol/ext-apps` `registerAppResource` + `RESOURCE_MIME_TYPE`, tools linked with `_meta.ui.resourceUri` (`registerAppTool`):
- `OrdersTable` (list_orders, `ui://orders-table`)
- `SalesChart` (get_sales_summary, `ui://sales-chart`)
- `OrderForm` (create_order, `ui://order-form`, calls `app.callServerTool`; server re-validates)

React rendering (`react-dom/client` `createRoot`), React-escaped text (no raw HTML injection), accessible markup + focus, bounded payloads, host theming (`applyHostTheme`, `hostcontextchanged`, light/dark). Standard MCP Apps only; **no Claude/ChatGPT-specific APIs**. Server re-checks caller company + RLS on every tool a widget calls; org from verified token; no org/user input. Built on the step-8 server (Better Auth + Hyperdrive + RLS + pgvector).

### Widget result extraction (fixed)
Tool data comes from `structuredContent` on the `toolresult` notification, NOT `content[0].text` (a plain-text summary). `toolResultData()` (`widgets/tool-result.ts`) prefers `params.structuredContent`, falls back to JSON `content[0].text`, else `{}`. `isError` handled. Handlers registered **before** `app.connect()`; `app.ontoolresult` used. `callServerTool` returns `CallToolResult`, `isError` checked.

### Widget build / serving on Cloudflare Workers (fixed)
`npm.cmd run build:widgets` -> `node widgets/build-widgets.mjs`: one self-contained single-file HTML per widget (`viteSingleFile`, single-input + `inlineDynamicImports`, no shared chunks, no remote CDN) -> `widgets/dist/*.html`, matching `src/widgets.ts`. It ALSO emits `src/widgets-html.gen.ts` embedding built HTML. `widgetHtml()` serves **embedded** HTML first; `node:fs readFileSync(process.cwd()/widgets/dist)` only a Node/local fallback; "Widget not built" notice last. **Why:** Cloudflare Workers has no runtime filesystem. Verified on local **workerd**: before `readAll '/bundle/...'`; now `registerWidgets` serves full embedded widget HTML (`notbuilt=false`, React present, `ui://orders-table|sales-chart|order-form`). A placeholder `src/widgets-html.gen.ts` (empty) keeps `npm.cmd run typecheck` working before any widget build. `npm.cmd run build` = `build:widgets && vite build`. `@cloudflare/vite-plugin`.

## What I verified locally (no fabrication; PASS only with evidence)

Current run, Windows PowerShell, `npm.cmd`. Exact results:
- `npm.cmd run typecheck` (`wrangler types && tsc`) -> **PASS, exit 0**. widgets also type-check standalone (`tsc --ignoreConfig --strict --jsx react-jsx ...DOM`).
- `npm.cmd run build:widgets` -> **PASS, exit 0** (3 self-contained HTML + `src/widgets-html.gen.ts`).
- `npm.cmd run build` -> **PASS, exit 0** (widgets + Worker `@cloudflare/vite-plugin`; index.js ~3.6 MB raw / ~918 KB gzip + assets).
- `npm.cmd test` (`vitest.node.config.ts`, real local **Postgres + pgvector** disposable `pgvector/pgvector:pg17`, `CREATE EXTENSION vector`, migrations 0001-0008 applied, two companies seeded; `fileParallelism:false`) -> **PASS, exit 0; 16 test files, 148 tests passed; 0 skipped.** When no admin Postgres at `TEST_ADMIN_DATABASE_URL` (default `127.0.0.1:55432`), DB-backed tests **skip cleanly**; skipped is not passed. Cross-tenant suites included. Current run used the already-running disposable test DB; **no production DB touched; no migrations applied to any production DB.**
- **workerd smoke test:** `registerWidgets` on Cloudflare `workerd`, no filesystem, serves embedded HTML, `notbuilt=false`.
- `npx wrangler check startup` -> **PASS** (Worker built; startup profile; ~4.37 MB bundle / ~1.05 MB gzip). `worker-startup.cpuprofile` artifact removed.
- `npx wrangler deploy --dry-run` -> **PASS** (bindings listed; **nothing deployed**; total ~4.37 MB / ~1.05 MB gzip < 3 MiB compressed). `wrangler.jsonc` `compatibility_date` `2026-12-03`, no `nodejs_compat` flag.
- **`npm.cmd run test:workers` (`@cloudflare/vitest-plugin`, Workers pool) -> BLOCKED on this Windows sandbox, NOT a step-9 code failure.** `@cloudflare/vitest-plugin` cannot `require("bufferutil")`; `undici` CJS/ESM shim `Cannot destructure property 'Console'`; 2 failed suites (`test/auth.test.ts`, `test/cimd.test.ts`, 0 tests). `AI`-binding warning shown; `*.node.test.ts` excluded from Workers pool. Official check is `npm.cmd test`. Not claimed green.
- **Active Cloudflare account:** OAuth login detected via `wrangler whoami`. **No account id/name/email/token printed; no token read.** `wrangler whoami` lists token *scopes*, not secret values. `wrangler types`/`check startup`/`dry-run` do not deploy or create resources. Nothing created, edited, or secreted.
- `.dev.vars.example` present (names + placeholders only); `.dev.vars`/`.env` git-ignored; `.dev.vars` not created; **no secrets committed or printed.** `wrangler.jsonc` has no secrets, only `REPLACE_WITH_YOUR_*`. `.gitignore` excludes `node_modules`, `dist`, `.wrangler`, `.dev.vars`, `.env`.

### On Windows use `npm.cmd`, not `npm`
On this machine `npm` resolves to a no-op shim (`C:\WINDOWS\system32\npm`); `npm run`/`npm test` silently do nothing. Use `npm.cmd run ...`, `npm.cmd test`. Inside npm-run scripts, inner `npm run` still works because npm prepends its own bin. `npx wrangler ...` for wrangler subcommands. No secrets printed.

## Deployment readiness (Phase 4, READ-ONLY; nothing created; stopped for approval)

- **Worker name** `learn-mcp-step-09`; `main` `src/index.ts`; **compatibility_date** `2026-12-03`; no `nodejs_compat` (on by default 2026-08-04); `observability` enabled.
- **Cloudflare account:** active OAuth login; no production Step-09 resources provisioned here. Not creating anything.
- **D1:** binding `AUTH_DB`, `learn-mcp-step-09-auth`, `migrations_dir` `migrations`; id **`REPLACE_WITH_YOUR_D1_DATABASE_ID`**; auth migrations NOT applied to a real D1. (D1 used only for Better Auth data.)
- **Hyperdrive:** binding `HYPERDRIVE`, id **`REPLACE_WITH_YOUR_HYPERDRIVE_CONFIG_ID`**; **query caching OFF** (must verify on real config); Neon connector connection string held by Hyperdrive, **not** in Worker source; no connection string printed; **connector role `stockroom_connector` NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE NOINHERIT; password set separately, not in source**; only migration owner uses `DATABASE_URL`, git-ignored. Worker reaches Neon only via Hyperdrive. **RLS FORCED on every business table; `USING`+`WITH CHECK org_id = current_setting('app.tenant_id',true)`; `app.tenant_id` per transaction `set_config(...,$1,true)`; `org_id` in every key/FK; no `TRUNCATE`; no `SECURITY DEFINER`; org from verified token; cross-tenant tests pass locally.**
- **KV:** `SETTINGS_KV`, id **`REPLACE_WITH_YOUR_KV_NAMESPACE_ID`**; tenant-prefixed keys.
- **AI:** `AI` binding (Workers AI `@cf/baai/bge-m3`, 1024-dim pgvector step-8; inherited). `WORKERS_AI_API_TOKEN`/`EMBEDDER` optional for step-8 tooling, not Step-09 widget rendering. `AI` binding warns it accesses remote resources in local Workers tests.
- **Better Auth:** `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, optional `BETTER_AUTH_TRUSTED_ORIGINS`, plus any OAuth-provider values the real flow needs; secrets **not** in `wrangler.jsonc`; set via `wrangler secret put` **only after separate approval**; **none set here; names only; no values printed.** `BETTER_AUTH_URL` must match final Worker origin (`https://<worker>.<account>.workers.dev` or custom domain); `BETTER_AUTH_TRUSTED_ORIGINS` + OAuth redirect/origin consistency; `/mcp` `requireMcpAuth` resource; `getBaseURL`. 
- **Neon:** isolated **Step-09 database/branch `step-09`** from step-8 branch; migrations `db/migrations/0001-0008`; `vector` extension; pgvector HNSW; **not** reuse Step-06/07 resources; **not created/applied here.**
- **`wrangler check startup`:** PASS. **`wrangler deploy --dry-run`:** PASS. 
- **Secret hygiene:** no secrets in source/NOTES; `.dev.vars.example` only committed; no `.dev.vars`; no printing.

### Exact blockers before real deploy (STOPPED for approval; Phase 5-7 NOT executed)

1. `REPLACE_WITH_YOUR_D1_DATABASE_ID` not filled; D1 `learn-mcp-step-09-auth` not created; auth `migrations` not applied. (Approval required.)
2. `REPLACE_WITH_YOUR_HYPERDRIVE_CONFIG_ID` not filled; Hyperdrive not created/configured; **query caching OFF not verified**; Neon connector string not set on Hyperdrive. (Approval required.)
3. `REPLACE_WITH_YOUR_KV_NAMESPACE_ID` not filled; KV namespace not created. (Approval required.)
4. `AI` binding provisioning on real account not verified. (Approval required.)
5. Isolated Step-09 Neon database/branch `step-09` not created; migrations `0001-0008` not applied to it; `stockroom_connector` not verified NOBYPASSRLS / password not set; RLS not verified on real Neon. (Approval required.)
6. `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS`, any OAuth secrets not set; final Worker origin unknown. (Approval required.)
7. No live `/mcp`; no deployment version; no production write testing. (Approval required.)

## Known blockers (not done; honest)

- **No live `/mcp`.** No Cloudflare deploy; placeholders above; no secrets set; no migrations applied; nothing verified against a live host. (Phase 5-7 need separate approval.)
- **No real-host rendering proof.** Widget render + `callServerTool` + error states + light/dark + host messaging in **claude.ai / Claude Desktop / ChatGPT** not run; **no `claude.png` + `chatgpt.png`; no OrdersTable/SalesChart/OrderForm screenshots; no paging/error/tenant-isolation evidence; no push; no form submission; no defence.** Code complete + locally verified (typecheck/build/tests 148); committed and tagged `step-09-done` locally; Phase 8-9 need a live deploy + user interaction; NOT fabricated.
- **Tenant isolation** implemented (org from verified token; RLS FORCED; server re-checks every tool a widget calls; `create_order` re-validates; no org/user input; cross-tenant tests pass with real Postgres); **end-to-end proof in a live host pending.** No production data writes during tests; `create_order` live testing only in an approved isolated test environment.
- `test:workers` blocked on Windows sandbox (env, not step-9 code); official check `npm.cmd test`.
- `DEPLOYMENT.md` does not exist in this step.

## What I would do differently next time

See Reflection.

## Reflection

- **What I learned:** MCP Apps `ui://` + `registerAppResource`, `_meta.ui.resourceUri`, React widgets as self-contained single-file bundles, `ontoolresult` + `structuredContent`, `callServerTool`, `isError`, host theming, server-side tenant re-check; and that Cloudflare Workers has no runtime filesystem (embed at build time).
- **What was hard / how I got past it:** reading `widgets/dist/*.html` at runtime fails on workerd (`/bundle`); fixed by embedding built HTML into `src/widgets-html.gen.ts` at `build:widgets`. Widgets read `content[0].text` (a summary) instead of `structuredContent`; fixed `toolResultData`. Widgets weren't real React; rewrote with `react-dom/client`. On Windows, `npm` shim no-ops; use `npm.cmd`. Workers-pool tests are sandbox-flaky; rely on `npm.cmd test` + a direct workerd smoke test.
- **What I'll learn next on my own:** verifying widget render + tool callbacks in claude.ai/ChatGPT on a live deploy; CSP; `cacheScope`; step 10. 

(Step 9 code complete + locally verified; tagged `step-09-done` locally. No deployment/screenshots/defence claimed. After separate approvals + real resources: `npm.cmd run deploy`, verify `/mcp`, capture genuine `claude.png` + `chatgpt.png`, update NOTES live URL + deployment version, then push the tag in GitHub Desktop with separate approval.)
