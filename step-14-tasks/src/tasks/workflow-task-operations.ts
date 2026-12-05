import { PROTOCOL_VERSION_META_KEY, ProtocolError, ProtocolErrorCode, type ServerContext } from "@modelcontextprotocol/server";
import { z } from "zod";
import { createTenantRouter, type RouterEnv, type TenantRouter } from "../tenant/router.js";
import { getCurrentMember, type TenantContext } from "../tenant/tenant.js";
import type { SalesReportParams } from "../workflows/generate-sales-report.js";
import { clientSupportsTasks, TASKS_EXTENSION } from "./tasks.js";

const TASK_ID = z.string().min(1).max(200).regex(/^sr_[A-Za-z0-9]+$/);
const TaskParams = z.object({ taskId: TASK_ID }).strict();
const TaskEnvelope = z.object({
  taskId: z.string(), status: z.enum(["working", "input_required", "completed", "failed", "cancelled"]),
  statusMessage: z.string().optional(), createdAt: z.string(), lastUpdatedAt: z.string(),
  ttlMs: z.number().int().nonnegative().nullable(), pollIntervalMs: z.number().int().positive().optional(),
}).passthrough();
const DetailedTask = z.union([
  TaskEnvelope.extend({ status: z.literal("working") }),
  TaskEnvelope.extend({ status: z.literal("input_required"), inputRequests: z.record(z.string(), z.unknown()) }),
  TaskEnvelope.extend({ status: z.literal("completed"), result: z.record(z.string(), z.unknown()) }),
  TaskEnvelope.extend({ status: z.literal("failed"), error: z.record(z.string(), z.unknown()) }),
  TaskEnvelope.extend({ status: z.literal("cancelled") }),
]);

interface ReportTaskRow {
  org_id: string; report_id: string; user_id: string; status: string; current_step: string | null;
  summary: Record<string, unknown> | null; refused_reason: string | null;
  created_at: string | Date; updated_at: string | Date;
}
interface TaskEnv extends RouterEnv {
  AUTH_DB: D1Database;
  SALES_REPORT_WORKFLOW: Workflow<SalesReportParams>;
}

interface WorkflowTaskState {
  status: string;
  error?: { message?: string } | null;
}

/** Map persisted report metadata plus a Workflow snapshot to the 2026 detailed-task shape. */
export function taskDetailsFromWorkflow(row: ReportTaskRow, state: WorkflowTaskState) {
  const taskId = row.report_id;
  const common = {
    taskId, createdAt: iso(row.created_at), lastUpdatedAt: iso(row.updated_at),
    ttlMs: null as number | null, pollIntervalMs: 2_000,
    ...(row.current_step ? { statusMessage: row.current_step } : {}),
  };
  if (state.status === "terminated") return { ...common, status: "cancelled" as const };
  if (state.status === "errored") return {
    ...common, status: "failed" as const,
    error: { code: -32603, message: state.error?.message ?? "Report workflow failed." },
  };
  if (state.status === "complete") {
    const result = {
      content: [{ type: "text", text: row.refused_reason ? `Report finished without publishing: ${row.refused_reason}` : `Report ${taskId} completed.` }],
      ...(row.summary ? { structuredContent: row.summary } : {}),
      ...(row.refused_reason ? { isError: true } : {}),
    };
    return { ...common, status: "completed" as const, result };
  }
  if (row.status === "failed") return {
    ...common, status: "failed" as const, error: { code: -32603, message: "Report workflow failed." },
  };
  return { ...common, status: "working" as const };
}

export async function requestWorkflowCancellation(instance: {
  status(): Promise<{ status: string }>;
  terminate(): Promise<void>;
}): Promise<boolean> {
  const state = await instance.status();
  if (["complete", "errored", "terminated"].includes(state.status)) return false;
  await instance.terminate();
  return true;
}

function taskNotFound(): ProtocolError {
  // Same response for unknown IDs and rows owned by another user or company.
  return new ProtocolError(ProtocolErrorCode.InvalidParams, "Task not found.");
}
function requireModernTasksRequest(ctx: ServerContext): void {
  const envelope = ctx.mcpReq.envelope as Record<string, unknown> | undefined;
  if (envelope?.[PROTOCOL_VERSION_META_KEY] !== "2026-07-28") {
    throw new ProtocolError(ProtocolErrorCode.MethodNotFound, "MCP Tasks is available only with protocol revision 2026-07-28.");
  }
  if (!clientSupportsTasks({ clientCapabilities: envelope?.["io.modelcontextprotocol/clientCapabilities"] })) {
    throw new ProtocolError(ProtocolErrorCode.MissingRequiredClientCapability, "Missing required client capability.", {
      requiredCapabilities: { extensions: { [TASKS_EXTENSION]: {} } },
    });
  }
}
function iso(value: string | Date): string { return value instanceof Date ? value.toISOString() : new Date(value).toISOString(); }

export async function findOwnedReportTask(
  taskId: string,
  tenant: TenantContext,
  env: Pick<TaskEnv, "AUTH_DB">,
  router: Pick<TenantRouter, "forTenant">,
): Promise<ReportTaskRow> {
  if (!TASK_ID.safeParse(taskId).success) throw taskNotFound();
  const member = await getCurrentMember(env.AUTH_DB, { userId: tenant.userId, orgId: tenant.orgId });
  if (member.organizationId !== tenant.orgId || member.userId !== tenant.userId) throw taskNotFound();
  const row = await router.forTenant(tenant, async (db) => {
    const result = await db.query(
      `SELECT org_id, report_id, user_id, status, current_step, summary, refused_reason, created_at, updated_at
       FROM reports
       WHERE org_id = current_setting('app.tenant_id', true) AND org_id = $1
         AND report_id = $2 AND user_id = $3
       LIMIT 1`,
      [tenant.orgId, taskId, tenant.userId],
    );
    return result.rows[0] as ReportTaskRow | undefined;
  });
  if (!row || row.org_id !== tenant.orgId || row.user_id !== tenant.userId) throw taskNotFound();
  return row;
}

/** Registers the modern 2026 Tasks methods that this SDK supports as explicit-schema custom methods. */
export function registerWorkflowTaskReadCancel(server: import("@modelcontextprotocol/server").McpServer, env: TaskEnv, tenant: TenantContext): void {
  const router = createTenantRouter(env);
  const ownedReport = (taskId: string) => findOwnedReportTask(taskId, tenant, env, router);

  server.server.setRequestHandler("tasks/get", { params: TaskParams, result: DetailedTask }, async ({ taskId }, ctx) => {
    requireModernTasksRequest(ctx);
    const row = await ownedReport(taskId);
    let workflow;
    try {
      workflow = await env.SALES_REPORT_WORKFLOW.get(taskId);
    } catch {
      throw taskNotFound();
    }
    return taskDetailsFromWorkflow(row, await workflow.status());
  });

  server.server.setRequestHandler("tasks/cancel", {
    params: TaskParams,
    result: z.object({}).strict(),
  }, async ({ taskId }, ctx) => {
    requireModernTasksRequest(ctx);
    await ownedReport(taskId);
    const instance = await env.SALES_REPORT_WORKFLOW.get(taskId);
    const cancellationRequested = await requestWorkflowCancellation(instance);
    if (cancellationRequested) {
      await router.forTenant(tenant, async (db) => {
        await db.query(
          `UPDATE reports SET current_step = 'cancel-requested', updated_at = now()
           WHERE org_id = current_setting('app.tenant_id', true) AND org_id = $1
             AND report_id = $2 AND user_id = $3`,
          [tenant.orgId, taskId, tenant.userId],
        );
      });
    }
    // Per the Tasks spec, this is an acknowledgement of cooperative cancellation; completion may race it.
    return {};
  });
}

export const workflowTaskSchemas = { params: TaskParams, result: DetailedTask };
