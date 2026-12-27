// ==========================================
// FILE: scripts/check-files.mjs
// PURPOSE: Fails if a source file is empty or holds another file's code. Run with: node scripts/check-files.mjs
// ==========================================
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const files = execSync('git ls-files --cached --others --exclude-standard "backend/src" "frontend/src"', { encoding: "utf8" })
  .split("\n")
  .filter((f) => /\.tsx?$/.test(f));

const problems = [];
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue; // deleted but not yet committed
  }
  if (text.trim() === "") problems.push(`${file} is empty`);

  // The banner at the top names the file the code belongs to.
  const named = /^\W*FILE: (\S+)/m.exec(text)?.[1];
  if (named && !file.endsWith(named)) problems.push(`${file} contains the code for ${named}`);
}

if (problems.length > 0) {
  console.error("Problems found:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`Checked ${files.length} files. No misplaced or empty files.`);
// ==========================================
// END OF FILE: scripts/check-files.mjs
// ==========================================