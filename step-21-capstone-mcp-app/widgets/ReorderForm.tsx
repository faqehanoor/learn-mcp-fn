import { escapeHtml, mount } from "./inventory-widget.js";
mount("Reorder form", (data) => {
  const rows = Array.isArray(data.rows) ? data.rows.filter((r: any) => r.needs_reorder) : [];
  return `<main><h1>Review low stock</h1><p>Choose a product and record a verified stock movement with the adjust_stock tool.</p><ul>${rows.map((r: any) => `<li>${escapeHtml(r.name)} (${escapeHtml(r.sku)}): ${escapeHtml(r.quantity_on_hand)} on hand; reorder point ${escapeHtml(r.reorder_point)}</li>`).join("")}</ul><label>Product ID <input readonly value="Choose from the inventory result"></label></main>`;
});
