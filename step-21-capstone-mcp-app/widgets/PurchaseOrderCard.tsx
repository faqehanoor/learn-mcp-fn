import { escapeHtml, mount } from "./inventory-widget.js";
mount("Purchase order card", (data) => `<main><h1>Purchase order</h1><p>Draft ${escapeHtml(data.id ?? "")}</p><p>${escapeHtml(data.message ?? "A manager must approve before sending.")}</p></main>`);
