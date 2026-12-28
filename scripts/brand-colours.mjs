// ==========================================
// FILE: scripts/brand-colours.mjs
// PURPOSE: Run once: recolours emails and PDF tickets to match the orange buyer theme.
// ==========================================
import { readFileSync, writeFileSync } from "node:fs";

const SWAPS = { "#e32636": "#e85d04", "#c9a45c": "#ff9f1c", "#8a6d2b": "#b45309" };

for (const file of ["backend/src/utils/emailTemplates.ts", "backend/src/modules/orders/ticketPdf.ts"]) {
  const before = readFileSync(file, "utf8");
  const after = before.replace(/#(?:e32636|c9a45c|8a6d2b)/gi, (hex) => SWAPS[hex.toLowerCase()]);
  if (after !== before) writeFileSync(file, after);
  console.log(`${after === before ? "Unchanged" : "Recoloured"}: ${file}`);
}
// ==========================================
// END OF FILE: scripts/brand-colours.mjs
// ==========================================