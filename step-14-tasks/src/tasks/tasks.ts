// Step 14: MCP Tasks extension (io.modelcontextprotocol/tasks, spec 2026-07-28 / SEP-2663).
//
// A long tool call returns a durable task handle instead of blocking. The task IS a Cloudflare Workflow
// instance: taskId == Workflow instance id, so any copy of this stateless Worker can answer for it.
//
// Wire methods (handled at the transport edge in src/index.ts, NOT inside the SDK tool handler, because
// MCP SDK v2 carries Tasks types but no Tasks runtime):
//   - tools/call "generate_sales_report"  -> CreateTaskResult { resultType: "task", taskId, status, ... }
//       ONLY when the client advertises io.modelcontextprotocol/tasks per request; otherwise normal result.
//   - tasks/get    { taskId }                                  -> DetailedTask (resultType: "complete")
//   - tasks/update { taskId, inputResponses }                  -> empty ack (resultType: "complete")
//   - tasks/cancel { taskId }                                  -> empty ack; terminates the Workflow run
//
// Lifecycle: working -> (input_required -> working) -> completed | failed | cancelled. Terminal states never change.
//
// Security (re-checked on EVERY request; nothing trusted from tool input):
//   - identity comes only from the verified token (org_id + sub), never from params;
//   - the task must belong to the caller's company (RLS + explicit org check); a guessed id reveals nothing;
//   - tasks/update must come from the SAME company + user who started the task;
//   - membership of the task's user is re-checked against D1 right before acting; a user removed while the
//     task waited is cancelled with a clear reason and nothing is written;
//   - the Workflow re-checks membership again before its consequential write (never trusting the start time).
import { getCurrentMember, type TenantContext } from "../tenant/tenant.js";
import { ORG_CLAIM } from "../auth/options.js";

/** MCP Tasks extension identifier. */
export const TASKS_EXTENSION = "io.modelcontextprotocol/tasks" as const;

/** The task-based tool name. */
export const TASK_TOOL_GENERATE_SALES_REPORT = "generate_sales_report" as const;

/** Cloudflare Workflow binding name (wrangler.jsonc). */
export const SALES_REPORT_WORKFLOW_BINDING = "SALES_REPORT_WORKFLOW" as const;

/** Cloudflare Workflow event type used for the input_required confirmation. */
export const CONFIRM_EVENT_TYPE = "confirm-large-report" as const;

/** Key in `inputRequests` for the elicitation, matched to the client's `inputResponses`. */
export const CONFIRM_INPUT_KEY = "confirm-large-report" as const;

/** A report covering more than this many days pauses for confirmation. */
export const LARGE_REPORT_DAYS = 365 as const;

/** How long the Workflow waits for the confirmation event before re-checking membership / cancelling. */
export const CONFIRM_TIMEOUT = "1 hour" as const;

/** Suggested polling interval + TTL handed back in CreateTaskResult / tasks/get. */
export const POLL_INTERVAL_MS = 2_000 as const;
export const TASK_TTL_MS = 24 * 60 * 60 * 1_000 as const;

export type TaskStatus = "working" | "input_required" | "completed" | "failed" | "cancelled";

/** MCP elicitation request surfaced in `inputRequests` (form mode). */
export interface ElicitRequestShape {
  method: "elicitation/create";
  params: {
    mode: "form";
    message: string;
    requestedSchema: {
      type: "object";
      properties: Record<string, { type: "boolean" | "string" | "number"; description?: string; title?: string }>;
      required?: string[];
    };
  };
}

export type InputRequests = Record<string, ElicitRequestShape>;

/** Client answer to one outstanding inputRequest (ElicitResult shape). */
export interface ElicitResultShape {
  action: "accept" | "decline" | "cancel";
  content?: Record<string, unknown>;
}
export type InputResponses = Record<string, ElicitResultShape>;

export interface Task {
  taskId: string;
  status: TaskStatus;
  statusMessage?: string;
  createdAt: string;
  lastUpdatedAt: string;
  ttlMs: number | null;
  pollIntervalMs?: number;
}

export type DetailedTask =
  | (Task & { status: "working" })
  | (Task & { status: "input_required"; inputRequests: InputRequests })
  | (Task & { status: "completed"; result: Record<string, unknown> })
  | (Task & { status: "failed"; error: { code: number; message: string; data?: unknown } })
  | (Task & { status: "cancelled" });

/** resultType discriminator added by the SDK v2 envelope; kept explicit for clarity. */
export interface CreateTaskResult extends Task {
  resultType: "task";
}

/** What we persist in sales_report_tasks; org + user re-checked, never taken from input. */
export interface SalesReportTaskRow {
  id: string;
  org_id: string;
  user_id: string;
  request_id: string;
  kind: string;
  status: TaskStatus;
  status_message: string | null;
  progress: number | null;
  input_key: string | null;
  input_request: ElicitRequestShape | null;
  result: Record<string, unknown> | null;
  error_code: number | null;
  error_message: string | null;
  created_at: string;
  last_updated_at: string;
}

/** Tenant envelope carried into the Workflow; re-checked when handled. */
export interface SalesReportTaskParams {
  orgId: string;
  userId: string;
  requestId: string;
  taskId: string;
  /** Ordered_at lower bound (inclusive), ISO 8601 date. */
  from: string | null;
  /** Ordered_at upper bound (inclusive), ISO 8601 date. */
  to: string | null;
  /** Window length in days; > LARGE_REPORT_DAYS triggers input_required. */
  windowDays: number;
  /** Whether to save the finished report to Neon `reports`. */
  publish: boolean;
}

// ------------------------------------------------------------------ capability check ----
export interface TasksCapableMeta {
  [key: string]: unknown;
}

/** Client advertised io.modelcontextprotocol/tasks in this request's _meta. Per-request; never inferred. */
export function clientSupportsTasks(meta: unknown): boolean {
  if (!meta || typeof meta !== "object") return false;
  const m = meta as Record<string, unknown>;
  const caps =
    (m["io.modelcontextprotocol/clientCapabilities"] as Record<string, unknown> | undefined) ??
    (m.clientCapabilities as Record<string, unknown> | undefined);
  if (!caps || typeof caps !== "object") return false;
  const ext = (caps as Record<string, unknown>).extensions;
  if (!ext || typeof ext !== "object") return false;
  return Object.prototype.hasOwnProperty.call(ext, TASKS_EXTENSION);
}

// ------------------------------------------------------------------ identity ----
/** Verified identity extracted from the token claims; never from request params. */
export interface VerifiedIdentity { userId: string; orgId: string; }

export function identityFromClaims(claims: Record<string, unknown> | null | undefined): VerifiedIdentity | null {
  if (!claims) return null;
  const userId = typeof claims.sub === "string" ? claims.sub : null;
  const orgId = typeof claims[ORG_CLAIM] === "string" ? (claims[ORG_CLAIM] as string) : null;
  if (!userId || !orgId) return null;
  return { userId, orgId };
}

/** Re-read current membership from D1; false if not an active member. Never throws for "not member". */
export async function isActiveMember(db: D1Database, ctx: Pick<TenantContext, "userId" | "orgId">): Promise<boolean> {
  try {
    await getCurrentMember(db, ctx);
    return true;
  } catch {
    return false;
  }
}

// ------------------------------------------------------------------ JSON-RPC ----
export interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
  _meta?: unknown;
}

export function jsonRpcResult(id: string | number | null, result: Record<string, unknown>): Response {
  return Response.json({ jsonrpc: "2.0", id, result }, { headers: { "content-type": "application/json" } });
}
export function jsonRpcError(id: string | number | null, code: number, message: string, data?: unknown): Response {
  return Response.json({ jsonrpc: "2.0", id, error: { code, message, ...(data === undefined ? {} : { data }) } }, { headers: { "content-type": "application/json" } });
}

export const JSONRPC_METHOD_NOT_FOUND = -32601;
export const JSONRPC_INVALID_PARAMS = -32602;
export const JSONRPC_INTERNAL_ERROR = -32603;
export const JSONRPC_UNAUTHORIZED = -32001;
export const JSONRPC_FORBIDDEN = -32003;

// ------------------------------------------------------------------ input_required ----
/** Build the elicitation for confirming a >1-year report. */
export function confirmLargeReportRequest(message: string): ElicitRequestShape {
  return {
    method: "elicitation/create",
    params: {
      mode: "form",
      message,
      requestedSchema: {
        type: "object",
        properties: {
          confirm: { type: "boolean", title: "Generate this large report", description: "Confirm you want a report covering more than one year of orders." },
        },
        required: ["confirm"],
      },
    },
  };
}

/** Did the client accept + confirm the large report? */
export function confirmationAccepted(responses: InputResponses, key: string = CONFIRM_INPUT_KEY): boolean {
  const r = responses?.[key];
  if (!r || r.action !== "accept") return false;
  return (r.content as { confirm?: unknown } | undefined)?.confirm === true;
}
