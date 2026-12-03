#!/usr/bin/env node
// PreToolUse hook for Edit|Write|MultiEdit.
// Rules that must hold every time, so they are code and not advice:
//   deny - env files (.env, .env.local, ...), except .env.example
//   deny - a migration that is already committed (write a new numbered file)
//   ask  - a migration that removes, renames or rewrites what exists: the owner
//          sees it and says yes or no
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

const input = payload?.tool_input ?? {};
const file = input.file_path ?? "";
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

  // Everything this edit would write, whichever tool is writing it.
  const text = [input.content, input.new_string, ...(input.edits ?? []).map((e) => e?.new_string)]
    .filter((t) => typeof t === "string")
    .join("\n")
    .replace(/--.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/'(?:[^']|'')*'/g, "''"); // words inside a string literal are not statements
  const destructive = text.match(
    /\b(drop\s+(table|column|schema|database|view|materialized\s+view|type|index|constraint|sequence)\b|truncate\b|delete\s+from\b|update\s+(only\s+)?\S+\s+set\b|rename\s+((column|constraint)\s+)?("?\w+"?\s+)?to\b|alter\s+table\s+(only\s+)?\S+\s+drop\b|alter\s+(column\s+)?"?\w+"?\s+(set\s+data\s+)?type\b)/i,
  );
  if (destructive) {
    decide(
      "ask",
      `This migration removes, renames or rewrites something that exists ("${destructive[0].replace(/\s+/g, " ")}"). It will run on the live database at the next ship and cannot be undone. Approve only if you agreed to this in the slice.`,
    );
  }
}
process.exit(0);
