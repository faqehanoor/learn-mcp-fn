# NOTES — Step 20: Billing and Distribution

> Skeleton. Fill in honestly. **Do not invent results** (no real Stripe purchase was run; no screenshots fabricated;
> nothing was deployed; no Neon was contacted by the automated tests). See `DISTRIBUTION.md` for directory materials.

## Live `/mcp` URL

`<your deployed https://.../mcp URL here>` — (not deployed in this session; you run `npm run deploy` yourself).

## What was implemented

- **Plans (free/pro/team)** with per-plan **monthly limits stored in Neon** (migration `db/migrations/0011_billing.sql`;
  `plans` table seeded; per-company state in `company_billing`, org-scoped + RLS forced). Seeded limits are a starting
  point, not a claim; tune to your real Cloudflare/Neon/Stripe costs. Per-plan monthly limit unit = "usage unit"
  (1 per tool call + extra weight for `add_policy_document`; see `usageUnits()`); UTC calendar month; resets monthly.
- **Plan check on EVERY tool call** (`src/billing/gate.ts` monkey-patches `server.registerTool`): read fresh plan
  from Neon; atomic reserve in **Durable Object `org:<orgId>`** (`UsageMeter`, `blockConcurrencyWhile`); on limit:
  clear **recoverable** message + **upgrade link** (dropped in `LISTING_MODE=chatgpt`); nothing was charged; the call
  is NOT executed. `get_my_plan` + `upgrade_plan` are usage-exempt recovery tools (still authenticated; upgrade is
  owner/admin). Cancellation stops **queued work** at next run-time check (`src/billing/queued-work.ts`; order imports
  + events).
- **`get_my_plan`** + small `ui://my-plan` widget (`widgets/MyPlan.tsx`); **no checkout inside**.
- **Stripe TEST MODE** (`src/billing/stripe.ts`, no SDK; `fetch` + form encoding):
  - `upgrade_plan` creates a Checkout session **server-side** for the signed-in company; **owner/admin only**
    (re-checked against D1); session id stored against company in Neon (`stripe_checkout_sessions`); plan applied
    **only on webhook**; `input_required` **URL-mode elicitation** to Checkout (never a form for card details);
    **plain upgrade-link fallback**; **sealed requestState** (step-16 `createRequestStateCodec`, Wrangler secret
    `REQUEST_STATE_SECRET`); **not registered** in chatgpt-listing mode.
  - **webhook `POST /webhooks/stripe`**: `Stripe-Signature` verified (HMAC-SHA256, constant-time, timestamp
    tolerance, raw body; `STRIPE_WEBHOOK_SECRET`); `StripeEvent` parsed; **org from stored record** (narrow
    `SECURITY DEFINER stripe_checkout_org` / `stripe_subscription_org` returning ONLY org_id), **never** event
    `metadata`/`client_reference_id`/client data; **set tenant** (`forTenant`, `app.tenant_id` per txn) **before**
    changing plan; **event id stored once** (`stripe_events`, `ON CONFLICT DO NOTHING`, no UPDATE/DELETE);
    **out-of-order ignored** (`event.created` vs `last_stripe_event_created`, `<=` guard); `checkout.session.completed`
    applies plan from OUR recorded session; `customer.subscription.deleted` -> free + `billing_status='canceled'`.
- **Costly-action confirmation** (`COSTLY_TOOLS`, currently `add_policy_document`; triggers when share of monthly
  limit ≥ 5% or would reach limit): **form-mode** elicitation stating usage share + sealed requestState (step-16
  bind: company + user + tool + canonical args + kind + expiry); plain two-call fallback; nothing spent before confirm.
- **ChatGPT-listing setting** `LISTING_MODE=chatgpt`: keeps limits; drops upgrade link + `upgrade_plan`. See
  `DISTRIBUTION.md`.
- **Secrets** as Wrangler secrets (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `REQUEST_STATE_SECRET`,
  `BETTER_AUTH_SECRET`); `.dev.vars.example` placeholders only; no keys committed; no secret in logs/tool output.

## requestState bind (step-16: what `bind` puts in)

- codec `bind(ctx)` = `canonicalJson({orgId,userId})` from the verified `ctx` (`ctx.http?.authInfo` / `ctx.authInfo`;
  empty strings if absent — symmetric mint/verify).
- sealed payload `p` = `{ kind, orgId, userId, tool, argsCanonical, ... }`; `argsCanonical = canonicalJson(args)`;
  expiry `exp` added by codec; TTL 600s; HMAC-SHA256 key = `REQUEST_STATE_SECRET` (>=32 bytes); constant-time verify.
- on retry we re-check `kind`, `orgId`, `userId`, `tool`, `argsCanonical`. Nothing secret is in the payload.

## Billing attack tests

`test/billing-attacks.node.test.ts` (no real Stripe; mock store; no DB) + `test/billing-gate.node.test.ts`. Run:
`npm test` (node, non-DB) / `npx vitest run --config vitest.node.config.ts`. Covered: signature good/tampered/wrong-
secret/stale/missing; non-admin upgrade refused; webhook session recorded against A can't change B even if metadata
names B; duplicate event once; out-of-order older event doesn't undo; **20 concurrent calls can't pass limit**
(DO one-at-a-time, serialized mock); cancellation stops queued work at next run-time check; sealed requestState
replay/tamper refusals. **Not verified against real Stripe or real Neon in this session.**

## Known limitations / what's still missing

- No real Stripe test-mode purchase was run (no Stripe keys); no deployed Worker; no real Neon applied.
- See `DISTRIBUTION.md` "What's still missing".

## Reflection (write your own; not invented here)

- What I learned: `<...>`
- What was hard and how I got past it: `<...>`
- What I will learn next on my own: `<...>`

## Verification update

- Events protocol handlers are wired into MCP initialization and registered per verified tenant. 
pm run typecheck: passed. Focused Events and billing tests: 34 passed across 3 files. PostgreSQL-backed tests report missing test DB/vector extension. events/list advertises only implemented poll and webhook delivery modes.
