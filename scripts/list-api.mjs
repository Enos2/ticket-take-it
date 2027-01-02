// ==========================================
// FILE: scripts/list-api.mjs
// PURPOSE: Writes docs/API.md, a list of every backend endpoint. Run with: node scripts/list-api.mjs
// ==========================================
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const rows = [];
const seen = new Set();

function walk(file, prefix, inherited) {
  const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");

  // name -> file, for routers imported from other files
  const imports = new Map();
  for (const [, names, from] of text.matchAll(/^import\s+(.+?)\s+from\s+"(\.[^"]+)";/gm)) {
    const target = join(dirname(file), `${from}.ts`);
    if (existsSync(target)) imports.set(names.trim(), target);
  }

  // Sign-in rules applied to the whole router, and lists such as `const manage = [authenticate, ...]`
  const lists = new Map([...text.matchAll(/^const (\w+) = \[([^\]]*)\];/gm)].map((m) => [m[1], m[2]]));
  const shared = inherited + [...text.matchAll(/^router\.use\(((?:authenticate|authorize)[^\n]*)\);/gm)].map((m) => m[1]).join(" ");
  const join2 = (a, b) => `${a}${b === "/" ? "" : b}` || "/";

  for (const match of text.matchAll(/^router\.(use|get|post|put|patch|delete)\(\s*"([^"]+)"/gm)) {
    const [opening, method, path] = match;
    // The whole statement: up to the next line that isn't indented or a closing bracket, minus the handler body.
    const rest = text.slice(match.index + opening.length).split(/\n(?![\s)])/)[0].split(/\basync\b|=>/)[0].replace(/^\s*,/, "");
    if (/^\s*watch/.test(rest)) continue; // a recorder in front of another route, not an endpoint
    if (method === "use") {
      const name = rest.trim().match(/^(\w+)/)?.[1];
      if (name && imports.has(name)) walk(imports.get(name), join2(prefix, path), shared);
      continue;
    }
    let rules = shared + rest;
    for (const [name, value] of lists) if (new RegExp(`\\b${name}\\b`).test(rest)) rules += value;
    const roles = rules.match(/authorize\(([^)]*)\)/)?.[1].replaceAll('"', "");
    const access = roles ? roles : /authenticate|guard|managed/.test(rules) ? "signed in" : "public";
    const key = `${method} ${join2(prefix, path)}`;
    if (!seen.has(key)) rows.push({ method: method.toUpperCase(), path: join2(prefix, path), access, file: relative(".", file).replaceAll("\\", "/") });
    seen.add(key);
  }

  // Routers mounted without a path, such as the sitemap
  for (const [, name] of text.matchAll(/^router\.use\((\w+)\);/gm)) if (imports.has(name)) walk(imports.get(name), prefix, shared);
}

walk("backend/src/routes/index.ts", "/api/v1", "");
rows.sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));

mkdirSync("docs", { recursive: true });
writeFileSync(
  "docs/API.md",
  `# Ticket Take It API\n\nResponses are \`{ success, data }\`. Signed-in calls send \`Authorization: Bearer <token>\`.\n"Access" is read from the route file; check the file if unsure. Request bodies are in the module's \`*.schema.ts\`.\n\n| Method | Path | Access | File |\n|---|---|---|---|\n` +
    rows.map((r) => `| ${r.method} | ${r.path} | ${r.access} | ${r.file} |`).join("\n") +
    "\n"
);
console.log(`Wrote docs/API.md with ${rows.length} endpoints.`);
// ==========================================
// END OF FILE: scripts/list-api.mjs
// ==========================================