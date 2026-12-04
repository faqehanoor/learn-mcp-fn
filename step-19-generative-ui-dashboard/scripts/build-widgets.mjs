import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { basename, resolve } from "node:path";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const pages = ["kpi-card", "orders-table", "sales-chart", "order-form", "sales-report"];
const root = resolve("widgets");
for (const [index, page] of pages.entries()) {
  await build({
    configFile: false,
    root,
    plugins: [react()],
    build: {
      outDir: "dist",
      emptyOutDir: index === 0,
      rollupOptions: { input: resolve(root, `${page}.html`), output: { inlineDynamicImports: true, entryFileNames: "assets/[name].js" } },
    },
  });
  const out = resolve(root, "dist");
  const htmlPath = resolve(out, `${page}.html`);
  let html = readFileSync(htmlPath, "utf8");
  html = html.replace(/<script\b([^>]*?)src=["']([^"']+)["']([^>]*)><\/script>/g, (_tag, before, src, after) => {
    const jsPath = resolve(out, "assets", basename(src));
    const js = readFileSync(jsPath, "utf8").replace(/<\/script/gi, "<\\/script");
    return `<script type="module"${before.replace(/\s*type=["'][^"']*["']/g, "")}${after.replace(/\s*crossorigin(?:=["'][^"']*["'])?/g, "")}>${js}</script>`;
  });
  writeFileSync(htmlPath, html);
}
if (readdirSync(resolve(root, "dist")).filter((x) => x.endsWith(".html")).length !== pages.length) throw new Error("widget output count mismatch");
