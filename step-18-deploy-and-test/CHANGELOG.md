# Changelog

All notable changes to this project are documented here. Format follows Keep a Changelog; versioning is semver (see `RELEASE-CHECKLIST.md`).

## [Unreleased]

- Step 18: three-environment `wrangler.jsonc` (dev / `env.staging` / `env.production`), `deploy:staging` / `deploy:production`, CI/CD workflow, `RELEASE-CHECKLIST.md`, `CROSS-CLIENT-TEST-PLAN.md`, `SECRETS.md`, `NOTES.md`, `ARCHITECTURE.md`, `scripts/check-architecture.sh`, step-17-style `scripts/evals.mjs` + `evals/`.
- Bound Durable Object `UserState`, Queues (order-import + Step-15 events, each + DLQ), Workflow `GenerateSalesReport` per environment. No secrets committed.

## [0.0.0]

- Initial scaffold (Step-15 copy renamed `learn-mcp-step-18`).
