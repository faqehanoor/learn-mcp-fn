# Step 03 — Resources and Prompts: implementation notes

**Status: Phase 4 finalization audit complete. Local tests/typecheck/dry-run pass. Live `/mcp` verified by MCP JSON-RPC audit. Dedicated Step-03 KV. NO production note CRUD. Claude/ChatGPT client verification NOT completed (no browser/UI access in this environment). No screenshots. No fabricated evidence. Not tagged `step-03-done`.**

This file records truthful status. The official bootcamp `README.md` in this folder is unchanged. Step 00/01/02 are unchanged. No secrets committed.

---

## The three MCP primitives (simple)

- **Tools = actions.** Operations the server performs (e.g. `create_note`, `delete_note`). The **model** chooses when to call; inputs are schema-validated; may have side effects.
- **Resources = data/context.** Read-only data at a URI. The **app or user** chooses what to attach; here, each note is `note://{id}` returning the note text.
- **Prompts = reusable prompt templates.** A named message template with optional arguments that a **person** picks; no side effects. Here, `summarize_notes` (optional `tag`).

---

## What was implemented (Step 03 only; Step 02 tools preserved)

**Unchanged:** `src/notes.ts`, `src/notes-kv.ts`, KV `NOTES`, note schema, note KV keys `note:{id}`, JSON storage, CRUD semantics, `createMcpHandler` once at module scope, `route: "/mcp"`, `McpServer`, MCP protocol `2026-07-28`, no `McpAgent`, no in-memory note state, no cross-step imports, Worker `learn-mcp-step-03`, no new bindings, no secrets. All four Step 02 tools (`list_notes`, `get_note`, `create_note`, `delete_note`) still work (verified).

**Added `src/notes-resource.ts`:**
- `note://{id}` `note` resource template registered with `server.registerResource(name, new ResourceTemplate("note://{id}", { list }), config, readCb)`.
- `resources/list`: every stored note as `note://{id}` (`name`, `title`, `description`, `mimeType: "text/plain"`); non-note KV keys excluded; read-only.
- `resources/read` `note://{id}`: `contents: [{ uri, mimeType: "text/plain", text: <note.content> }]` — **note text as text/plain**; no KV mutation.
- Unknown note -> `ResourceNotFoundError` (`-32602`, `data.uri`). Malformed `note://{id}` (empty id, extra path/query/hash, wrong scheme, non-`note://`, trailing slash) -> recoverable `ResourceNotFoundError` (`-32602`); no crash; no KV change.
- `resources/templates/list` returns `note://{id}` (`name: "note"`, `mimeType: "text/plain"`).

**Added `src/summarize-notes.ts`:**
- `server.registerPrompt("summarize_notes", { argsSchema }, cb)`.
- `prompts/list` + `prompts/get`. `summarize_notes`, optional **`tag`** string argument (`required: false`, string-only, `.trim().min(1).max(50)`, no other fields; invalid/empty/non-string/extra rejected `-32602`).
- `prompts/get` returns `messages: [{ role: "user", content: { type: "text", text } }]`; text instructs the model to use notes tools (`list_notes`, `get_note`) + `note://{id}` resources, optionally filtered by `tag`, and summarize; no side effects; no KV mutation.

**Capabilities** advertised on `server/discover`: `resources: { listChanged: true, subscribe: false }`, `prompts: { listChanged: false }`, `tools: { listChanged: false }`.

---

## Resource list-changed notifications

- `notifications/resources/list_changed`, emitted **through the handler's notify controls**: `mcp.notify.resourcesChanged()`. (`mcp` = `createMcpHandler(...)`; `StatelessMcpHandler.notify: ServerNotifier`; `ServerNotifier.resourcesChanged(): void`.)
- Emitted **only after a successful `create_note`** and **only after a successful `delete_note`** (KV write/delete already succeeded). **NOT** emitted on failed operations, invalid input/schema rejection, `NOTE_NOT_FOUND`, reads, `list_notes`/`get_note`, `resources/list`/`resources/read`/`resources/templates/list`, `prompts/*`, or `tools/list`.
- (The `McpServer.sendResourceListChanged()` API also exists in `@modelcontextprotocol/server@2.4.0`, but we deliberately use the handler-level `mcp.notify`, per official Step 03. `notifications/resources/updated` / per-resource `subscribe` is **not** implemented; `subscribe: false`.)
- Safe no-op when no subscriber is open.

**Notification limitations (accurate):**
- **Stateless `createMcpHandler`.** A fresh `McpServer` is built per request; there is no persistent session. `mcp.notify` publishes onto an **in-process `InMemoryServerEventBus`** on **this handler instance** (Cloudflare `agents` `createStatelessMcpHandler` does **not** expose `bus`; `mcp.bus` is not available).
- The notification **only reaches clients with an open `subscriptions/listen` stream on the SAME handler**, which opted in (`params.notifications.resourcesListChanged: true`); server first sends `notifications/subscriptions/acknowledged`. This is official Step 03's stated caveat. It is fine for this step.
- **Not cross-instance / not cross-Worker / not durable / not broadcast**; nothing persists across requests; no replay; no delivery guarantee to clients that are not currently listening. A multi-process deployment would need a shared `ServerEventBus`, which the Cloudflare `agents` wrapper does not expose.
- Clients re-fetch `resources/list` on receipt. Workers KV itself is eventually consistent (up to ~a minute stale); `resources/list`/`resources/read` reflect KV as read.

---

## Step 02 preservation

`src/notes.ts`, `src/notes-kv.ts`, `test/notes.test.ts`, KV schema, CRUD, tool names/schemas/annotations unchanged. `test/notes.test.ts` (8 tests) still passes. No duplicate handlers. No in-memory state. `createMcpHandler` once at module scope; KV read at call time via `cloudflare:workers` `env`. Resources/prompts are read-only and cause **no KV mutation**; notification emission reads nothing and writes nothing to KV.

---

## Automated tests (local; no production CRUD)

`npm test` (`vitest run`, `@cloudflare/vitest-plugin` + miniflare local KV + `SELF.fetch`, protocol `2026-07-28`, `MCP-Protocol-Version` + `Mcp-Method` + `Mcp-Name` headers + `_meta`, local `env.NOTES`, `clearNotes` `beforeEach`). **29 tests, 2 files, all passing.**

- `test/notes.test.ts` (Step 02, 8): unchanged.
- `test/resources-prompts.test.ts` (Step 03, 21):
  - `resources/list` empty before; note `note://{note_id}` after `create_note`; removed after `delete_note`; URI correctness; `mimeType text/plain`.
  - `resources/read` correct note text; text/plain; `uri`; unknown id `-32602`; malformed `note://{id}` `-32602` (no crash; no KV change); read-only (no KV mutation).
  - `resources/templates/list` `note://{id}`; template list callback; matching read.
  - `prompts/list` `summarize_notes` optional `tag` `required:false`; `prompts/get` no-arg + no-`arguments`; `prompts/get` with `tag`; instructs to use notes tools + `note://{id}` resources; no side effects; invalid tag / extra / non-string rejected; no KV mutation.
  - list-changed: `mcp.notify.resourcesChanged` once on successful create; once on successful delete; not on reads; not on failed/invalid create; not on failed delete; not on missing note.
  - Step 02 tools still listed: `create_note`, `delete_note`, `get_note`, `list_notes`.

**No unwanted KV mutation** from resource/prompt operations (KV snapshot before/after). No notification on no-op/failed ops.

**Notification test detail (honest):** list-changed **emission** is verified by spying `mcp.notify.resourcesChanged` (`vi.spyOn`). End-to-end SSE delivery on `subscriptions/listen` is **not** asserted inside `@cloudflare/vitest-plugin` because Cloudflare Workers forbids accessing an I/O stream created in one request handler from a different request ("Cannot perform I/O on behalf of a different request"); a `subscriptions/listen` request **does** return `200 text/event-stream` + `notifications/subscriptions/acknowledged` with `resourcesListChanged: true`. Delivery to listeners is provided by `@modelcontextprotocol/server` `ServerNotifier` + `listenRouter`. **No fabricated test results.**

---

## Verification performed (real, local)

- `npm run typecheck` -> `wrangler types && tsc`, **TypeScript strict, passes** (also `wrangler types` regenerates `worker-configuration.d.ts`, `NOTES: KVNamespace`).
- `npm test` -> **29 passed (2 files)**.
- `wrangler deploy --dry-run` -> **bundle builds; `--dry-run: exiting now.`; NOT deployed**; `env.NOTES (58dcb5ef66c4447baf17d4d3a9631c0d) KV Namespace`.
- `wrangler dev` local (`KV Namespace mode local`) + **MCP Inspector `@modelcontextprotocol/inspector` 2.17.0** (CLI; `npx @modelcontextprotocol/inspector --cli ... --transport http`):
  - `initialize` -> `capabilities.resources.listChanged=true`, `subscribe=false`, `prompts.listChanged=false`, `tools.listChanged=false`; `protocolVersion 2025-11-25` (Inspector's legacy `initialize`; server also supports 2026-07-28 `server/discover`); server `stockroom-inventory-step-03`.
  - `tools/list` -> `create_note`, `delete_note`, `get_note`, `list_notes`.
  - `resources/list` -> `{ resources: [] }` (no production KV; local empty).
  - `resources/templates/list` -> `note://{id}`.
  - `prompts/list` -> `summarize_notes`, optional `tag`.
  - `prompts/get summarize_notes` -> user message; `prompts/get --prompt-args tag=sales` -> tagged variant.
  - `GET /mcp` -> 405; `POST /mcp` -> 200/202. No production calls.
- Protocol-level `server/discover` (2026-07-28, `_meta`) verified in automated tests/local runs: `supportedVersions ["2026-07-28"]`, `resources.listChanged=true`, `subscribe=false`, `prompts.listChanged=false`, `tools.listChanged=false`.
- **Not verified:** claude.ai, Claude Desktop, ChatGPT, real MCP Inspector web UI; **no screenshots**; **no `claude.png`/`chatgpt.png`**. (Phase 3 separately verifies the **live** `/mcp`; see below. Local Phase-2 results above remain accurate.)

---

## Deployment readiness / blockers

- ✅ Code + tests + typecheck + `wrangler deploy --dry-run` pass locally; no secrets; `.dev.vars.example` only; no `.dev.vars`.
- ✅ Official Step 03 `README.md` unchanged; Step 00/01/02 unchanged; no `README` edits; no commit/push/tag.
- ✅ **Deployment blocker resolved:** Step 03 now has its OWN dedicated KV namespace; no longer inherits Step-02 KV.
- ✅ Code + tests + typecheck + `wrangler deploy --dry-run` re-passed after deployment.

---

## Phase 3 — Deploy & Verify (REAL results; nothing fabricated)

**Deployed.** Worker **`learn-mcp-step-03`**. **Live URL `https://learn-mcp-step-03.faqehanoor022.workers.dev`**; **`/mcp` = `https://learn-mcp-step-03.faqehanoor022.workers.dev/mcp`**. `wrangler deploy` -> `Uploaded learn-mcp-step-03`, `Deployed learn-mcp-step-03`, version `1e72601d-c06b-46af-ab11-739e69c760a6`, Worker startup 67 ms, bundle `1252.80 KiB / gzip 217.86 KiB`. (Version id from that deploy; re-run `wrangler deploy` for a new one.)

### Dedicated KV namespace (NOT Step 02 KV)

- Created **NEW dedicated Cloudflare KV namespace `learn-mcp-step-03-notes`, id `58dcb5ef66c4447baf17d4d3a9631c0d`** via `wrangler kv namespace create learn-mcp-step-03-notes`.
- `wrangler kv namespace list` before create showed only Step-02 `NOTES` `89bc0b6f2868429180861cfb98cbc42a`; after create shows both; **Step 03 uses `58dcb5ef66c4447baf17d4d3a9631c0d`, NEVER Step 02's `89bc0b6f2868429180861cfb98cbc42a`.**
- Updated **ONLY Step 03 `wrangler.jsonc`** `kv_namespaces`: `binding NOTES`, `id 58dcb5ef66c4447baf17d4d3a9631c0d`. Step 00/01/02 `wrangler.jsonc` untouched. No `wrangler kv key put`; **no production note CRUD**. Fresh namespace -> empty. KV id is not a secret.
- `wrangler types` regenerated `worker-configuration.d.ts` (`NOTES: KVNamespace`); `typecheck` passes; `wrangler deploy --dry-run` shows `env.NOTES (58dcb5ef66c4447baf17d4d3a9631c0d)`. No `nodejs_compat` change; `learn-mcp-step-03`; no secrets.

### Live `/mcp` verification (REAL; no production note CRUD; nothing fabricated)

Verified via **raw MCP JSON-RPC POST** + **MCP Inspector CLI `@modelcontextprotocol/inspector@2.17.0`** against `https://learn-mcp-step-03.faqehanoor022.workers.dev/mcp`:

- **`initialize`** -> `protocolVersion 2025-11-25`, `capabilities.resources.listChanged=true`, `subscribe=false`, `prompts.listChanged=false`, `tools.listChanged=false`, `serverInfo stockroom-inventory-step-03`. SSE `event: message` + `data`. (Inspector uses legacy `initialize`.)
- **`server/discover`** (2026-07-28 `_meta io.modelcontextprotocol/protocolVersion + clientCapabilities`, `MCP-Protocol-Version: 2026-07-28`, `Mcp-Method`) -> `application/json`, `supportedVersions ["2026-07-28"]`, same `listChanged/subscribe` caps.
- **`tools/list`** -> `list_notes`, `get_note`, `create_note`, `delete_note`.
- **`resources/list`** -> `{ "resources": [] }` (production KV empty; no notes; no CRUD).
- **`resources/templates/list`** -> `note://{id}` (`name note`, `mimeType text/plain`).
- **`prompts/list`** -> `summarize_notes`, optional `tag` `required:false`.
- **`prompts/get summarize_notes`** -> user message; **`prompts/get --prompt-args tag=sales`** -> tagged variant. (`Mcp-Name: summarize_notes`.) Safe; no KV.
- **`resources/read`** `note://00000000-0000-4000-8000-000000000000` -> recoverable `-32602` not found. **Successful `resources/read` NOT verified on production** (no safe production test data; creating production notes forbidden); verified in local miniflare tests. (`Mcp-Name: <uri>`.) No production note created/deleted.
- `GET /mcp` -> 405; `POST /mcp` -> 200/202.

### Re-run after deploy

`npm test` -> **29 passed (2 files)**; `npm run typecheck` -> `wrangler types && tsc` **pass**; `wrangler deploy --dry-run` -> **builds; NOT deployed**; `env.NOTES (58dcb5ef66c4447baf17d4d3a9631c0d)`.

### Screenshots

**No screenshots captured.** No screenshot/browser UI tool is available; **no `claude.png`/`chatgpt.png`**; nothing fabricated.

### Remaining blockers / not verified

- **No Claude/ChatGPT verification** (claude.ai, Claude Desktop, ChatGPT custom MCP not accessed); no screenshots; no `step-03-done` tag; no submission; **no commit/push**.
- **No production note CRUD**; production KV remains empty; `resources/read` success not verified on production (no safe test data; forbidden to create).
- **No `notifications/resources/updated`; `subscribe:false`; list-changed reaches only open `subscriptions/listen` on same handler; not cross-instance; `mcp.bus` not exposed; KV eventually consistent.**
- **No live `subscriptions/listen` end-to-end assertion on production**; verified locally + SDK semantics; no Claude/ChatGPT listen test.
- **No real Claude/ChatGPT screenshots or evidence.**

---

## Phase 4 — Finalization audit (REAL; nothing fabricated)

**Date:** 2026-12-01 (environment date). **Scope:** Step 03 only (`step-03-resources-and-prompts/`). Unrelated untracked files preserved: `step-00-readiness-check/NOTES.md`, `step-01-hello-world/worker-configuration.d.ts`.

### Pre-flight audit

- Read `AGENTS.md` and official Step 03 `README.md`. Confirmed Step 03 follows the bootcamp rules: TypeScript strict, `createMcpHandler` once at module scope, `route: "/mcp"`, no `McpAgent`, no `nodejs_compat`, KV for notes, no cross-step imports, README unchanged.
- Git: branch `main`, up to date with `origin/main`, HEAD `0292cfdd25f175867abe28ce3b9c0a1dda59cb86` before this finalization commit. Remotes: `origin=https://github.com/faqehanoor/learn-mcp-fn.git`, `upstream=https://github.com/panaversity/learn-mcp.git`.
- Step 03 files are the intended implementation/test/config/docs set; `node_modules/`, `.wrangler/`, `dist/`, `.dev.vars` are absent/ignored. No `claude.png`/`chatgpt.png` present.
- Dedicated KV confirmed: Step 03 `wrangler.jsonc` uses `NOTES` binding `58dcb5ef66c4447baf17d4d3a9631c0d` (`learn-mcp-step-03-notes`). Step 02 uses `89bc0b6f2868429180861cfb98cbc42a` — different, not reused.

### Live `/mcp` verification (real MCP JSON-RPC over HTTPS; no production CRUD)

Endpoint: `https://learn-mcp-step-03.faqehanoor022.workers.dev/mcp`

| Check | Result |
| --- | --- |
| `initialize` | 200 SSE; `protocolVersion 2025-11-25`; capabilities `tools.listChanged=false`, `resources.listChanged=true, subscribe=false`, `prompts.listChanged=false`; server `stockroom-inventory-step-03 v0.0.0` |
| `tools/list` | 4 tools: `list_notes`, `get_note`, `create_note`, `delete_note` with expected schemas/annotations |
| `resources/list` | `{ "resources": [] }` (production KV empty; no CRUD performed) |
| `resources/templates/list` | `note://{id}` template (`name: note`, `mimeType: text/plain`) |
| `prompts/list` | `summarize_notes` with optional `tag` (`required:false`) |
| `prompts/get summarize_notes` | User message instructs use of `list_notes`/`get_note` and `note://{id}` resources; no side effects |
| `resources/read note://00000000-0000-4000-8000-000000000000` | Recoverable `-32602`, "Note ... was not found", `data.uri` present; no crash; no KV change |

**Not verified on production:** successful `resources/read` for an existing note (production KV empty; creating production notes is forbidden). Successful resource read is verified by local miniflare tests.

### Client verification (honest)

- **Claude (claude.ai / Claude Desktop): NOT VERIFIED.** This environment has no Claude UI/browser/MCP connector session and no screenshot capture tool. I did not fabricate connection status or screenshots.
  - Manual steps: Claude Desktop/claude.ai → add custom MCP connector/server URL `https://learn-mcp-step-03.faqehanoor022.workers.dev/mcp` (supported remote MCP connector flow) → confirm tools `list_notes/get_note/create_note/delete_note` discovered → confirm resources list shows notes / `note://{id}` template and a note can be attached/read → confirm `summarize_notes` prompt appears and runs (with and without `tag`) → capture `claude.png` showing a note attached as resource and prompt run.
- **ChatGPT (custom MCP server / Apps/Plugins flow): NOT VERIFIED.** No ChatGPT UI/browser access in this environment. I did not fabricate connection status or screenshots.
  - Manual steps: ChatGPT → Apps/connectors/custom MCP server → add `https://learn-mcp-step-03.faqehanoor022.workers.dev/mcp` → verify tool discovery/calls → check how ChatGPT exposes resources/prompts (support varies; record actual behavior) → capture `chatgpt.png` or document limitation in NOTES.

### Notifications (inspection + local tests)

- Implementation: `mcp.notify.resourcesChanged()` called only after successful `create_note` and successful `delete_note` in `src/index.ts`. Reads/failed ops do not call it.
- Local tests verify: emit on successful create; emit on successful delete; no emit on reads/list/resources/prompts; no emit on invalid/failed create; no emit on failed/missing delete. `mcp.notify.resourcesChanged` is spied (`vi.spyOn`).
- Limitation: stateless handler, in-process bus, delivery only to open `subscriptions/listen` streams on same handler instance; not cross-instance/durable/broadcast. End-to-end SSE delivery not asserted in vitest due Workers I/O isolation; no live subscription test performed.

### Quality checks (Step 03 only)

| Check | Result |
| --- | --- |
| `npm test` | **PASS** — 2 files, 29 tests passed |
| `npm run typecheck` | **PASS** — `wrangler types && tsc` |
| `npx wrangler deploy --dry-run` | **PASS** — bundle 1252.80 KiB / gzip 217.86 KiB; `env.NOTES (58dcb5ef66c4447baf17d4d3a9631c0d)`; `--dry-run: exiting now.` |
| `git diff` (tracked) | No tracked changes before staging |
| Secrets / `.dev.vars` | No `.dev.vars`; `.dev.vars.example` only; no secrets in staged files |
| Official README | `step-03-resources-and-prompts/README.md` unchanged (tracked, no diff) |
| Step 02 KV ID | Not used in Step 03; Step 03 uses `58dcb5ef66c4447baf17d4d3a9631c0d` |
| Unrelated files | Preserved untracked: `step-00-readiness-check/NOTES.md`, `step-01-hello-world/worker-configuration.d.ts` |

### Remaining official checklist blockers (do not tag `step-03-done`)

- [ ] Works in claude.ai or Claude Desktop — **not verified here**
- [ ] Works in ChatGPT (custom MCP server), or NOTES records how ChatGPT shows resources/prompts today — **not verified here**
- [ ] `claude.png` and `chatgpt.png` committed in this step's folder — **missing**
- [ ] Tagged `step-03-done` and pushed — **NOT done** (blocked by missing client verification/screenshots)
- [ ] Submitted through form — outside this environment

**Tag rule:** No `step-03-done` tag created. This commit is a truthful implementation milestone only.
