# Step 17 — NOTES

## What this step adds

- **Testing:** existing unit + integration + cross-tenant isolation tests kept; `npm test` / `npm run test:node`
  (Node pool) and `npm run test:workers` (Cloudflare Workers pool) exist. Real-Postgres tests are **DB-gated**:
  they `describe.skip` when no Postgres is available (`TEST_DB_READY != "1"`; globalSetup prints a warning and
  sets `TEST_DB_READY=0`). New two-test-user isolation tests over MCP in `test/isolation/`.
- **Evals:** `evals/` — 30 realistic prompts (sales manager + staff), `npm run evals` (choice-only + read-only
  MCP-connector runs against a staging server), results scaffolding in `evals/results/`. **Not run here** (no
  Anthropic key); `ANTHROPIC_API_KEY` in `.dev.vars`. No results fabricated. See `evals/README.md`.
- **Observability:** structured JSON logging of every tool call; custom `withSpan` spans around DB/queue/workflow;
  Workers Logs + traces enabled in `wrangler.jsonc`; `OBSERVABILITY.md`. No secrets/PII.
- **Architecture:** `ARCHITECTURE.md`; `scripts/check-architecture.sh` (R0–R6); `NOTES.md` (this file).
- **CI:** `.github/workflows/ci.yml` — typecheck + tests + architecture check on every push; Step-18 extension point.

## Architecture check — demonstrated drift detection

`scripts/check-architecture.sh` was verified to **fail** on a deliberate violation and **pass** after revert:

```text
$ # deliberate drift: append `import pg from "pg";` to src/tools/company.ts
ARCHITECTURE VIOLATION [rule=R1-db-driver-only-in-tenant-module] .../src/tools/company.ts:169 imports DB driver 'pg'; only src/tenant may
check-architecture: FAIL
$ # reverted (file restored from backup)
check-architecture: OK
```

## Honest status in THIS environment

- `npm run typecheck` — see run output (reported honestly in the task result).
- `npm run check-architecture` — passes.
- Non-DB tests pass; **DB-gated tests skip** when no Postgres at `127.0.0.1:55432`
  (Docker not running here); `npm run test:workers` needs the Cloudflare Workers pool.
- **Not done here (require external resources):** real Postgres run, `npm run test:workers` in workerd, CI run on
  GitHub, `npm run evals` with `ANTHROPIC_API_KEY`, screenshots (`claude.png`/`chatgpt.png`), `wrangler deploy`,
  `wrangler tail`/Workers Logs + traces inspection in the dashboard.

## Reflection

<!-- PLACEHOLDER. Write your own reflection here. Do NOT copy another step's. This space is intentionally left
     blank; nothing has been written on your behalf. AGENTS.md asks each step to end with a Reflection. -->
_TODO (learner): what I learned, what was hard and how I got past it, what I will learn next on my own._
