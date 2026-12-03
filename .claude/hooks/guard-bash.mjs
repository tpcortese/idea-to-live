#!/usr/bin/env node
// PreToolUse hook for Bash. Blocks the few commands that are hard to undo.
// Each rule names the safe way to do the same job.
import { readFileSync } from "node:fs";

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason },
    }),
  );
  process.exit(0);
}

let cmd = "";
try {
  cmd = JSON.parse(readFileSync(0, "utf8"))?.tool_input?.command ?? "";
} catch {
  deny("guard-bash could not read its input, so it refused the command.");
}
if (!cmd) process.exit(0);

const RULES = [
  [/\bgit\s+push\b[^|;&]*(\s--force(-with-lease)?\b|\s-f\b)/, "Force pushes rewrite history other sessions rely on. Merge origin/main into the branch instead."],
  [/\bgit\s+push\b[^|;&]*\s(origin\s+)?(HEAD:)?(refs\/heads\/)?main\b/, "Nothing is pushed straight to main. `npm run ship` checks the work, merges it, and confirms it is live."],
  [/\bgit\s+(commit|push)\b[^|;&]*--no-verify\b/, "Checks are not skipped. Fix what the check reports."],
  [/\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r)[a-zA-Z]*\s+(\/|~|\$HOME|\.|\.\.|\*)(\s|$)/, "That would delete the project or the home folder. Name the specific path to remove."],
  [/\b(drop\s+(table|database|schema)|truncate\s+table?)\b/i, "Destructive database statements need the owner's yes in the conversation first, and belong in a numbered migration."],
  [/\b(cat|less|more|head|tail|grep|sed|awk)\b[^|;&]*\s\.env(\.[\w.]+)?(\s|$)(?<!\.env\.example\s?)/, "Env files hold secrets. Read .env.example for the names; values stay in Vercel."],
  [/\bgh\s+auth\s+login\b/, "GitHub is already connected through the session. Use `gh api repos/...` for anything the built-in tools do not cover."],
];

for (const [re, why] of RULES) if (re.test(cmd)) deny(why);
process.exit(0);
