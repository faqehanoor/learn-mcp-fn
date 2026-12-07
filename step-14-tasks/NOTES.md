Live `/mcp` URL: **Pending deployment.** No endpoint is claimed for this step.

# Step 14 — Tasks

## What is in this step

Step 14 keeps the tenant-scoped sales-report fallback tools (`start_sales_report`, `get_report_status`, `approve_report`) AND exposes the Step 13 `generate_sales_report` Workflow as standard MCP Tasks on top of the existing **`reports` table + Cloudflare Workflow**. No separate task store is added.

**MCP Tasks lifecycle (implemented + unit-tested; not yet verified against a live Tasks-capable client).** All task operations require protocol revision `2026-07-28` + the advertised `io.modelcontextprotocol/tasks` capability; every operation re-checks **verified company + user ownership + current D1 membership** on each request; identity is never taken from params; unknown id / invalid id / other company / other owner / removed member -> `Task not found.`; **terminal states (completed/failed/cancelled) never change**; JSON-RPC errors are returned (invalid params, method-not-found, missing-capability, internal).

- **Task creation from `tools/call`:** `generate_sales_report` (task-augmented tool) creates the Workflow instance + durable `reports` row and returns a **`CreateTaskResult`** (`resultType:"task"`, task id == Workflow instance id, `working`, `ttl`, `createdAt`, `lastUpdatedAt`, `pollInterval`, `statusMessage`; step-14 `ttlMs`/`pollIntervalMs` aliases also emitted). `start_sales_report` remains the non-task fallback. Server advertises `tasks:{list,cancel,requests.tools.call}` + `extensions[io.modelcontextprotocol/tasks]`.
- **`tasks/get`:** `working` | `input_required` | `completed` (+ `result`) | `failed` (+ `error`) | `cancelled`, mapped from Workflow status + `reports`. Result retrieval = `tasks/get`.`result` and `tasks/result`.
- **`tasks/update`:** answers `input_required`. The only pause is **`confirm-large-report`** (report covers **>1 year** of orders; `LARGE_REPORT_DAYS=365`). The Workflow waits on `CONFIRM_EVENT_TYPE` with `CONFIRM_TIMEOUT`; `tasks/update` accepts `inputResponses[confirm-large-report]` = `{action:'accept',content:{confirm:true}}`. **Same company + user** who started; membership re-checked in D1; **a user removed while the task waits in `input_required` is CANCELLED instead of continuing** (Workflow terminated, `reports.status='cancelled'`, confirm event not sent); the Workflow **re-checks membership again before any consequential work**. Decline/cancel/not-confirm/timeout -> cancelled. No task can be answered into a terminal state.
- **`tasks/cancel`:** cooperative cancellation; **terminates the Workflow**; marks `reports.status='cancelled'`; owned + member-checked; **idempotent on terminal**; acknowledgement only (completion may race).
- **`tasks/result`:** completed result payload; error if failed/cancelled/not-ready. **`tasks/list`:** caller's own tasks in this company.
- **TaskStatus widget:** `ui://task-status` (`widgets/TaskStatus.tsx`) shows working/input_required then result/error/cancelled; safe text rendering; tenant safety server-side. Built with `npm run build:widgets`.
- **States:** `queued/working -> input_required -> working -> (awaiting-approval) -> completed(published|refused|completed) | failed | cancelled`. Refused report = completed task with `isError`. (Step-13 admin approval remains a separate `approval` event / `approve_report`.)

**Persistence:** `reports` (RLS forced, `(org_id,report_id)`, `user_id`, `current_step`, `status`, `summary`, `refused_reason`, `created_at/updated_at`). Migration **`0011_task_states.sql`** widens `status` CHECK to include `cancelled`; `input_required` tracked in `current_step`. `input_required` has no separate input-response ledger; the confirm event is the single answer path. **Migration NOT applied; no remote migration run.**

## SDK note

`@modelcontextprotocol/server` **2.4.0** ships `TaskSchema`/`CreateTaskResultSchema`/`CancelTaskResultSchema` wire types + `TaskStatusSchema` (incl. `input_required`) but **no modern Tasks runtime**, and does not list `tasks/update`. Operations are implemented as **explicit-schema custom methods** (`server.server.setRequestHandler(...)`); `tasks/update` is registered as a custom method. **Not claiming full Tasks support until verified against a live Tasks-capable server runtime + client.** Client support varies (see MCP client matrix); `start_sales_report` fallback covers clients without Tasks.

## Local verification and deployment

Typecheck (`wrangler types && tsc`) passed. Node tests: new `test/task-lifecycle.node.test.ts` (+15) and existing `workflow-task-operations` (7) pass; covers **success, invalid ids, cross-tenant, ownership, removal/authority, cancellation, terminal states, input_required, result retrieval, task creation shape, expiration/timeout (`CONFIRM_TIMEOUT`/`APPROVAL_TIMEOUT`)**. Step-14-only runs pass; full suite has **pre-existing** failures unrelated to this work: 14 DB-gated suites need real PostgreSQL (none here; `127.0.0.1:55432` refused; `role stockroom_owner already exists`) and 1 pre-existing `order-import-csv` count test. **`npm run build` passed** (widgets incl. `task-status` + Worker bundled). No Postgres integration run. **No deployment, no remote migration, no secrets, no cloud changes.** Live `/mcp` URL, Claude/ChatGPT acceptance, screenshots, defence remain pending.

## Reflection — complete in your own words

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
