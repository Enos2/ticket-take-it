// ==========================================
// FILE: scripts/theme-glows.mjs
// PURPOSE: Run once: makes the coloured background glows follow the theme instead of fixed red and gold.
// ==========================================
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

let changed = 0;
for (const name of readdirSync("frontend/src", { recursive: true })) {
  if (!String(name).endsWith(".tsx")) continue;
  const file = join("frontend/src", String(name));
  const before = readFileSync(file, "utf8");
  const after = before.replaceAll("227,38,54", "var(--glow-a)").replaceAll("201,164,92", "var(--glow-b)");
  if (after !== before) {
    writeFileSync(file, after);
    changed++;
  }
}
console.log(`Updated ${changed} files.`);
// ==========================================
// END OF FILE: scripts/theme-glows.mjs
// ==========================================