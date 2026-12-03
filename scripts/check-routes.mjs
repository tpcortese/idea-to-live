#!/usr/bin/env node
// Every API route says who may call it. A route file under app/api must either
// call requireUser() (signed-in callers only; see .claude/skills/add-accounts)
// or carry a first-line comment `// public: <why anyone may call this>`.
// Why: the commonest way a small app leaks data is a route nobody decided
// was public. This makes the decision explicit and reviewable.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const api = join(root, "app", "api");
// The auth provider's own catch-all handler is its sign-in surface.
const EXEMPT = [/^app\/api\/auth\//];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/^route\.(ts|js)$/.test(name)) yield p;
  }
}

const findings = [];
if (existsSync(api)) {
  for (const file of walk(api)) {
    const rel = relative(root, file).split("\\").join("/");
    if (EXEMPT.some((re) => re.test(rel))) continue;
    const src = readFileSync(file, "utf8");
    const isPublic = /^\s*\/\/ public: \S+/.test(src);
    const isGuarded = /\brequireUser\s*\(/.test(src);
    if (!isPublic && !isGuarded) findings.push(rel);
  }
}

if (findings.length) {
  console.error("These API routes do not say who may call them:");
  for (const f of findings) console.error("  " + f);
  console.error("Call requireUser() first, or start the file with `// public: <reason>`.");
  process.exit(1);
}
console.log("routes: ok");
