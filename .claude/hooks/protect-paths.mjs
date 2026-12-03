#!/usr/bin/env node
// PreToolUse hook for Edit|Write|MultiEdit.
// Two rules that must hold every time, so they are code and not advice:
//   deny - env files (.env, .env.local, ...), except .env.example
//   deny - a migration that is already committed (write a new numbered file)
// Fails closed: if the input cannot be read, the edit is refused.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

function decide(decision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: decision, permissionDecisionReason: reason },
    }),
  );
  process.exit(0);
}

let payload;
try {
  payload = JSON.parse(readFileSync(0, "utf8"));
} catch {
  decide("deny", "protect-paths could not read its input, so it refused the edit.");
}

const file = payload?.tool_input?.file_path ?? "";
if (!file) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const rel = path.relative(root, path.resolve(root, file)).split(path.sep).join("/");
const base = path.basename(rel);

if (/^\.env(\..+)?$/.test(base) && base !== ".env.example") {
  decide(
    "deny",
    "Env files hold secrets and are never written from a session. Secrets live in Vercel's environment variables; list the names (not values) in .env.example.",
  );
}

if (/^db\/migrations\/.+\.sql$/.test(rel)) {
  let committed = false;
  try {
    execFileSync("git", ["cat-file", "-e", `HEAD:${rel}`], { cwd: root, stdio: "ignore" });
    committed = true;
  } catch {}
  if (committed) {
    decide(
      "deny",
      "This migration is already committed and may have run on the live database. Add a new numbered file in db/migrations/ instead.",
    );
  }
}
process.exit(0);
