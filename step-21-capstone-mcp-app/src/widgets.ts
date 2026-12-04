import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { McpServer } from "@modelcontextprotocol/server";
import { registerAppResource, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";

export function registerWidgets(server: McpServer): void {
  const entries = [
    ["Stock table", "ui://inventory/stock", "stock-table"],
    ["Reorder form", "ui://inventory/reorder", "reorder-form"],
    ["Purchase order card", "ui://inventory/purchase-order", "purchase-order-card"],
    ["Inventory KPI dashboard", "ui://inventory/kpis", "inventory-kpi"],
  ] as const;
  for (const [name, uri, file] of entries) {
    registerAppResource(server, name, uri, {}, async () => {
      let html = "<!doctype html><meta charset=\"utf-8\"><p>Widget bundle not built; run npm run build:widgets.</p>";
      try { html = readFileSync(join(process.cwd(), "widgets", "dist", `${file}.html`), "utf8"); } catch { /* Local build may not have run yet. */ }
      return { contents: [{ uri, mimeType: RESOURCE_MIME_TYPE, text: html }] };
    });
  }
}
