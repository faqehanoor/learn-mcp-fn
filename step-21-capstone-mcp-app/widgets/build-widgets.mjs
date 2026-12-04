import { mkdir, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const views = [
  ["stock-table", "./StockTable.tsx"],
  ["reorder-form", "./ReorderForm.tsx"],
  ["purchase-order-card", "./PurchaseOrderCard.tsx"],
  ["inventory-kpi", "./InventoryKpi.tsx"],
];
const widgetDir = fileURLToPath(new URL(".", import.meta.url));
await mkdir(resolve(widgetDir, "dist"), { recursive: true });
for (const [name, entry] of views) {
  const result = await build({ absWorkingDir: widgetDir, nodePaths: [resolve(widgetDir, "../node_modules")], entryPoints: [entry], bundle: true, write: false, format: "iife", platform: "browser", target: "es2022", minify: true });
  const script = result.outputFiles[0]?.text;
  if (!script) throw new Error(`No widget output for ${name}`);
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'"><title>${name}</title><style>body{font:15px system-ui,sans-serif;margin:1rem;color:var(--color-text-primary,#222)}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:.5rem;border-bottom:1px solid #8884}dl{display:grid;grid-template-columns:1fr auto;gap:.5rem}</style></head><body><div id="root">Waiting for inventory data…</div><script>${script}</script></body></html>`;
  await writeFile(resolve(widgetDir, `dist/${name}.html`), html, "utf8");
}
console.log(`Built ${views.length} self-contained inventory widgets.`);
