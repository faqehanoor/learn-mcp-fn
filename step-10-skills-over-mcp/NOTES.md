# Step 10 Notes - Skills over MCP (shared + per-company skills)

## Live Server URL

**Deployed 2026-12-07:** `https://learn-mcp-step-10.faqehanoor022.workers.dev/mcp`

Verified unauthenticated: `GET /mcp` and `POST /mcp` → **401** with an OAuth `WWW-Authenticate` challenge; `/.well-known/oauth-protected-resource/mcp` → **200**; `/api/auth/ok` → **200**. Authenticated tool/skill calls from Claude/ChatGPT are **not yet verified**; no screenshots yet. **Milestone (step 10): project-defence video link (not recorded; not fabricated).**

Deployment record:
- Worker `learn-mcp-step-10`; D1 `learn-mcp-step-10-auth` (`f16b5bf1-f72a-4def-807e-3bf9b4265a67`); auth migrations `0001`–`0002` applied remotely during this deploy.
- Hyperdrive `33135cc6bbd1410c94dedbc98c5ea38b`, caching **disabled**, connector role `stockroom_connector` (`bypassrls=false`).
- Neon: project `damp-mode-01933772` (`Step 10`), branch **`step-10`** (`ep-gentle-pine-bdb10kuc`), database `neondb`; migrations `0001`–`0009` applied, pgvector `0.8.7` present.
- Secrets: `BETTER_AUTH_SECRET` (48 random chars), `BETTER_AUTH_URL`.
- Fix applied during deploy: added `"alias": { "zod/v4": "zod" }` to `wrangler.jsonc`; without it the real deploy failed pre-upload with `ZodLazy is not a constructor` (code 10021), same as steps 4 and 7.

## What I built
Skills over MCP extension (`SkillsExtension`, `SkillSource`, `@modelcontextprotocol/server/ext/skills`, `SKILLS_LIST_METHOD`/`SKILLS_GET_METHOD`):
- shared `monthly-sales-review` skill (`skills/`, no company data);
- per-company `company-playbook` skill rendered from DB `company_playbook` (`org_id`; `forTenant`; `cacheScope private`);
- per-company skills listed + served only to that company; identical not-found for no-caller; `cacheScope private` for per-company results;
- `resources/read` returns a `SkillReadResult` `{ text, mimeType }` (not an MCP `{ contents }` envelope); `skills/list`, `skills/get`, `resources/read`;
- one extension per server, `strict:false`, extension-wide `cacheHint CACHE_PRIVATE`, registered before connecting; this SDK version applies one cache scope to all skills, so even the shared skill is privately cached; **fallback: rest of server works if client lacks skills**;
- client-support status vs client matrix noted; tenant isolation preserved (step-7/8/9 server, Better Auth + Hyperdrive + RLS; no org/user input;
  membership/role re-checked per request; shared skill no company data; per-company results not public-cached); MCP Apps widgets (step 9) retained.
No secrets; `.dev.vars.example` added; no `NOTES.md` fabrication.

## Skills over MCP support status
Client support rolling out; `strict:false` + fallback; verify in claude.ai/ChatGPT; see client matrix. Record support + fallback in NOTES when testing live.

## Typecheck fix (Step 10 skills.ts)
`SkillReadResult` is `{ text: string; mimeType?: string } | { bytes: Uint8Array; mimeType?: string }`, NOT `{ contents: [...] }`.
Fixed `read()` to return `{ text, mimeType }`; removed `as SkillReadResult`. `npm run typecheck` now passes.
`npm install` + committed `package-lock.json`; `@cloudflare/vite-plugin` pinned `1.70.2`; `workerd@1.20261127.1`; `allowScripts` matches.

## Widgets (step 9 retained)
`npm run build:widgets` -> self-contained `widgets/dist/*.html` (`widgetHtml` reads `widgets/dist/<file>.html`); `npm run build`. `node:fs` read caveat noted.

## What I verified locally (no fabrication)
- `npm run typecheck` (`wrangler types && tsc`) -> pass. `npx tsc` -> pass. `npm run build` + `npm run build:widgets` -> pass. `package-lock.json` present.
- `npm test` (`test:node`) -> pure-logic tests pass; **Postgres-backed suites require reachable admin Postgres + pgvector**; not claiming green here.

## Known blockers (not done; honest)
- `wrangler dev`/`wrangler deploy` not verified (workerd/creds in sandbox); ZodLazy fix step-4; `npm run build && wrangler deploy`.
- No live `/mcp`, no `claude.png` + `chatgpt.png` (monthly-sales-review + company playbook in Claude/ChatGPT or client-support note),
  no project-defence video link (milestone step 10; not recorded); work committed locally and tagged `step-10-done`, not pushed; no `step-10-done` on origin.
- `REPLACE_WITH_YOUR_*` placeholders; SETTINGS_KV/D1/Hyperdrive ids; `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE`; `DATABASE_URL` (migrations only);
  `BETTER_AUTH_*`; `WORKERS_AI_API_TOKEN`; `EMBEDDER`; `ENTERPRISE_DATABASE_URLS`; query caching OFF; pgvector (step 8+).
- Skills extension client support partial; fallback verified only locally; **`node:fs` read on Workers** not verified; live MCP not verified.
- Postgres tests need admin PG + pgvector; `TEST_DB_READY` contradiction (repo) not re-fixed here.

## Local verification rerun (2026-12-05)
- Added `test/skills.node.test.ts` for shared/per-company listing, tenant-scoped `skills/get` digest changes, `resources/read` isolation, unavailable callers, and denial of member playbook updates.
- Focused Skills tests: **3 passed**.
- `npm run typecheck`: **passed** (Wrangler generated bindings and TypeScript checking completed). Wrangler printed an `EPERM` warning while writing logs outside this workspace.
- `npm run build`: **passed** (three self-contained widget files plus Worker bundle). Vite warned that `inlineDynamicImports` is ignored with single-file code splitting disabled; the bundle completed. Wrangler printed the same out-of-workspace log warning.
- Full `npm run test:node -- --reporter=dot`: **blocked** by local PostgreSQL at `127.0.0.1:55432` refusing the connection. Result: 13 database-backed suites failed setup because `TEST_CONNECTOR_URL` was unavailable; 3 files passed, with 26 tests passed and 116 skipped. No remote database was contacted.
- Live deployment, client support checks, screenshots and the Step 10 defence remain pending. No deployment was attempted.

## What I would do differently next time
(see Reflection)

## Reflection
- **What I learned:** Skills over MCP `SkillSource`, shared vs per-company skills, `cacheScope private`, `SkillReadResult` `{text}` shape, `cacheHint`, `strict:false` fallback.
- **What was hard / how I got past it:** `SkillReadResult` vs `{contents}` (TS2352); generated `SkillReadResult` shape; missing lockfile + pinned `@cloudflare/vite-plugin`/`workerd`; widget single-file build.
- **What I'll learn next on my own:** live skills in claude.ai/ChatGPT; skill `cacheScope`; `memorySkillFiles`/storage-backed shared skills; retrieval/tenant tests against real Neon+pgvector; then milestone defence.

(No deployment/screenshots/defence claimed. Verified locally: `npm run typecheck`, `npm test`, `npm run build`. Step-10 work committed locally and tagged `step-10-done`, not pushed; still needed for full submission: live `/mcp`, `claude.png` + `chatgpt.png`, recorded defence, pushed tag.)

Test-harness follow-up (2026-12-05): fixed Vitest database URL transfer with `provide`/`inject`; PostgreSQL-backed suites now skip cleanly when local Postgres is absent. Final full Node suite: **3 files passed, 13 skipped; 26 tests passed, 116 skipped**. The focused Skills suite covers listing, per-company read/digest behavior, no-caller denial, and member update refusal. Live client support checks and the Step 10 defence remain pending deployment.
