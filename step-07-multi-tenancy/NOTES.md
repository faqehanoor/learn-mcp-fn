# Step 07 Notes

## Status
Step 07 **deployed** to Cloudflare Workers on 2026-12-07. Live endpoint: **https://learn-mcp-step-07.faqehanoor022.workers.dev/mcp**. Verified unauthenticated: `GET /mcp` and `POST /mcp` both return **401** with `WWW-Authenticate: Bearer resource_metadata="https://learn-mcp-step-07.faqehanoor022.workers.dev/.well-known/oauth-protected-resource/mcp"`; that metadata returns **200**, `/sign-in` returns **200**, `/api/auth/ok` returns **200**. Authenticated tool calls from Claude/ChatGPT are **not yet verified** and there are **no screenshots yet**. The earlier `ZodLazy is not a constructor` deploy blocker is resolved by the `alias.zod/v4=zod` fix (same as step 4); a real `wrangler deploy` succeeds. See `DEPLOYMENT.md`.

## Deployment record (2026-12-07)

- **Worker:** `learn-mcp-step-07` → `https://learn-mcp-step-07.faqehanoor022.workers.dev`
- **D1:** `learn-mcp-step-07-auth` (`4f74f9cc-7620-44ca-9113-12f162b8e81f`); auth migrations already applied remotely (Better Auth tables present).
- **Hyperdrive:** `e61c0433266f44e780b4e57c2ae6808b`, query caching **disabled**, connecting as `stockroom_connector` (verified `rolbypassrls=false`).
- **KV:** `SETTINGS_KV` = `6076f25f736b4234b9a37b2471976ef4`.
- **Neon:** project `purple-scene-06698963` (`Step 07`), branch `production`, database `neondb`; migrations `0001`–`0007` applied (7 files, `schema_migrations` tracked).
- **Secrets:** `BETTER_AUTH_SECRET` (48 random chars, generated locally), `BETTER_AUTH_URL`.
- **No test user was created.** An authenticated tool call is therefore unverified; production email verification is not configured (`DEPLOYMENT.md` §6), so a sign-up would remain unverified.
- **Operator note:** deploy must use `wrangler deploy --config wrangler.jsonc` after deleting a stale `.wrangler/deploy/config.json`; otherwise Wrangler redirects to an old `dist/learn_mcp_step_07/wrangler.json` that still has `REPLACE_WITH_…` placeholders.

## What was built (official requirements)
- TENANCY.md decision record; tenant module {orgId,userId,role,tier} per request; membership+role re-checked every request; tenantKey,tenantObjectName,TenantEnvelope; no org/user input.
- tenant router shared HYPERDRIVE + RLS vs enterprise own Hyperdrive->own Neon; tenants table; db:migrate:all; no tool knows tier.
- list_my_companies, get_company_settings, admin update_company_settings (KV org:<orgId>:settings, cleared; Neon+RLS), admin invite_member, admin remove_member; reconnect to switch; no email; verified-email accept; 403.
- migration 0007 tenants+company_settings RLS; preserved Step-6 RLS/auth.
- test/tenancy/ cross-tenant; **169 green (18 files) on 2026-12-05; 180 green (19 files) re-verified 2026-12-06** on real local PostgreSQL 17; typecheck + build green. Dedicated-tier routing now exercised against a real second local database; company tools (settings/invite/remove) covered.

## What I learned
- Multi-tenant isolation models (shared + RLS vs dedicated DB); tenant context `{ orgId, userId, role, tier }` resolved once per request from verified token; never from tool input; membership + role re-checked in DB per request; `forTenant` sets `app.tenant_id` per transaction; tenant router shared vs enterprise; `org:` prefixed KV; cross-tenant tests; no switch-company tool; `cacheScope private`.

## What was hard / how I got past it
- Provisioning shared + dedicated Neon + Hyperdrive + local Postgres; cross-tenant + removal/demotion tests; **wrangler deploy blocked pre-upload `ZodLazy is not a constructor` (code 10021, @modelcontextprotocol/core@2.4.0 z.lazy + zod@4.6.7 + wrangler@4.169.0; `--dry-run` skips; `wrangler check startup` can't reproduce; not retried/bypassed; see step-4 fix)**.

## What I'll learn next on my own
- Verifying `wrangler dev`/`deploy` (ZodLazy) + live `/mcp`, real Claude/ChatGPT two-company + cross-company-refused screenshots, `@better-auth/sso`, then step 8 pgvector.

## Local verification rerun (2026-12-05)
- `npm run typecheck`: **passed** (Wrangler generated bindings and `tsc` exited 0). Wrangler logged an `EPERM` warning trying to write outside this workspace; type generation completed.
- `npm run build`: **passed** (Vite transformed 827 modules and completed). Wrangler emitted the same log-path warning; build exited 0.
- `npm run test:node -- --reporter=dot`: **blocked by local Postgres** at `127.0.0.1:55432` (connection refused). Result: 13 database-backed files failed in setup because `TEST_CONNECTOR_URL` was unavailable; 2 files passed, 23 tests passed and 116 were skipped. No remote database was contacted or changed.
- The earlier 139-test result was recorded before the disposable PostgreSQL service was available; this rerun did not reproduce it. It is superseded by the final audit rerun below, where `pg-test` was running.
- Deployment, live URL, Claude/ChatGPT sessions and screenshots remain pending; no deployment was attempted.

## Test-harness follow-up (2026-12-05)
Fixed Vitest global-setup transfer to use `provide`/`inject`, and database-backed suites now skip when local PostgreSQL is absent. Final `npm run test:node -- --reporter=dot`: **2 files passed, 13 skipped; 23 tests passed, 116 skipped**. Start the disposable local PostgreSQL service to execute the cross-tenant, RLS, membership, and integration tests.

## Final audit rerun with disposable PostgreSQL (2026-12-05)
Docker container `pg-test` (`postgres:17-alpine`, `127.0.0.1:55432`) was started so the real database suites run.
- `npm run typecheck`: **passed** (`wrangler types && tsc`, exit 0).
- `npm test -- --reporter=dot`: **169 tests passed, 18 files passed**, exit 0. Includes real shared + real dedicated
  enterprise databases, cross-tenant RLS, company tools, invite/remove guards, and the enterprise router.
- `npm run build`: **passed** (Vite production build, exit 0).
- `npm run test:workers`: **still failing in this environment** before running tests: `@cloudflare/vitest-plugin`
  cannot resolve `bufferutil` / "Fallback service failed to fetch module". This is the same Windows Workers-pool
  module-resolution issue seen in earlier steps; it is not a Step-07 logic failure and is not claimed as passing.
- Fixes made in this audit: `update_company_settings` no longer resets currency on a partial update; `remove_member`
  now refuses self-removal and reports a member outside the caller's company as not found; `migrate-all.mjs` no longer
  pretends an owner connection can enumerate RLS-protected `tenants`; added company-tool and dedicated-tier tests.
- Browser invitation-acceptance page `/accept-invitation` added (signed-in; verified email; no injection; Node-tested); **not live-verified; email-verification + `/sign-in` page added; dev/test `captureVerificationEmail`; no production email provider configured**.
- Still not done: deployment, live `/mcp`, Claude/ChatGPT screenshots, push. (Locally committed and tagged `step-07-done`.)
  See `STEP07-FINAL-AUDIT.md` and `DEPLOYMENT.md`.





## TEST ACCOUNT (test DB only, not a personal user)
- Created on live test DB learn-mcp-step-07-auth + Neon production test org on 2026-12-07.
- Email: stockroom-test@example.com, password removed (test account only); name Stockroom Test, role admin.
- emailVerified set to 1 in D1 **manually for testing only**; no real verification email was sent (step 07 ships captureVerificationEmail, no production provider).
- Auto-created organization Stockroom Test's company. Remove this test account before production.





