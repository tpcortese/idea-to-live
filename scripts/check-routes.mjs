#!/usr/bin/env node
// Every API route says who may call it, in a way that cannot be forgotten.
//
//   private  export const GET = withUser(async (req, user) => { ... });
//   public   first line of the file:  // public: <why anyone may call this>
//
// A private handler built with withUser() only runs for a signed-in caller.
// A file is one or the other; a route that needs both is two files.
//
// Server actions ("use server") are not allowed: they are endpoints anyone can
// call, and they do not pass through this check. Use a route under app/api.
//
// Why: the commonest way a small app leaks data is an endpoint nobody decided
// was public. This makes the decision explicit, mechanical and reviewable.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const METHODS = "GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS";
// Only the auth provider's own catch-all handler is exempt. Any other route
// under app/api/auth (a custom sign-in or sign-up endpoint) says `// public:`.
const EXEMPT = [/^app\/api\/auth\/\[\.\.\.[A-Za-z]+\]\/route\.(ts|js)$/];

function* walk(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(tsx?|jsx?|mjs)$/.test(name)) yield p;
  }
}

const rel = (file) => relative(root, file).split("\\").join("/");
// Comments and strings cannot satisfy or trip the check.
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");

const findings = [];

for (const dir of ["app", "lib", "components"]) {
  for (const file of walk(join(root, dir))) {
    const src = stripComments(readFileSync(file, "utf8"));
    if (/^\s*["']use server["']/m.test(src)) {
      findings.push(`${rel(file)}  uses a server action ("use server"). Use a route under app/api instead.`);
    }
  }
}

for (const file of walk(join(root, "app", "api"))) {
  if (!/(^|\/)route\.(ts|js)$/.test(rel(file))) continue;
  const path = rel(file);
  if (EXEMPT.some((re) => re.test(path))) continue;
  const raw = readFileSync(file, "utf8");
  if (/^\s*\/\/ public: \S+/.test(raw)) continue;
  const src = stripComments(raw);

  for (const m of src.matchAll(new RegExp(`export\\s+(?:async\\s+)?function\\s+(${METHODS})\\b`, "g"))) {
    findings.push(`${path}  ${m[1]} is a plain function. Write: export const ${m[1]} = withUser(async (req, user) => { ... })`);
  }
  for (const m of src.matchAll(new RegExp(`export\\s+const\\s+(${METHODS})\\s*(?::[^=]+)?=\\s*([A-Za-z_$][\\w$]*)?`, "g"))) {
    if (m[2] !== "withUser") {
      findings.push(`${path}  ${m[1]} is not built with withUser(). Write: export const ${m[1]} = withUser(async (req, user) => { ... })`);
    }
  }
  if (new RegExp(`export\\s*\\{[^}]*\\b(${METHODS})\\b`).test(src) || /export\s+\*/.test(src)) {
    findings.push(`${path}  re-exports its handlers. Declare each one in this file with withUser().`);
  }
  if (!new RegExp(`export\\s+(?:const|async\\s+function|function)\\s+(${METHODS})\\b`).test(src)) {
    findings.push(`${path}  exports no handler this check can see.`);
  }
}

if (findings.length) {
  console.error("These endpoints do not say who may call them:");
  for (const f of findings) console.error("  " + f);
  console.error("A private route is built with withUser() (skill add-accounts). A public one starts with `// public: <reason>`.");
  process.exit(1);
}
console.log("routes: ok");
