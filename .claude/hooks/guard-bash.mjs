#!/usr/bin/env node
// PreToolUse hook for Bash.
//   deny - the few commands that are hard to undo; each rule names the safe way
//   ask  - shipping to the live site once the project is in preview-first mode
// This is a seatbelt, not a sandbox: it stops the plain mistakes. A shell can
// always spell a command some way a pattern does not expect. What contains the
// damage is that the session runs in a throwaway cloud machine and the project
// lives in GitHub, where every commit can be restored.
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

let cmd = "";
try {
  cmd = JSON.parse(readFileSync(0, "utf8"))?.tool_input?.command ?? "";
} catch {
  decide("deny", "guard-bash could not read its input, so it refused the command.");
}
if (!cmd) process.exit(0);

const DENY = [
  [/\bgit\s+push\b[^|;&]*(\s--force(-with-lease)?\b|\s-[a-zA-Z]*f[a-zA-Z]*\b|\s\+\S)/, "Force pushes rewrite history other sessions rely on. Merge origin/main into the branch instead."],
  [/\bgit\s+push\b[^|;&]*[\s:](refs\/heads\/)?main(?![\w./-])/, "Nothing is pushed straight to main. `npm run ship` checks the work, merges it, and confirms it is live."],
  [/\bgit\s+(commit|push)\b[^|;&]*--no-verify\b/, "Checks are not skipped. Fix what the check reports."],
  [/\b(drop\s+(table|database|schema|view|type|index)\b|truncate\s+(table\s+)?(only\s+)?["\w])/i, "Destructive database statements need the owner's yes in the conversation first, and belong in a numbered migration."],
  [/(^|[\s/"'=<>(])\.env(\*|\.(?!example(?![\w.*]))[\w.*]+)?(?=$|[\s"';|&<>)])/, "Env files hold secrets and are not read, written or loaded from a session. Read .env.example for the names; values stay in Vercel."],
  [/\bgh\s+auth\s+login\b/, "GitHub is already connected through the session. Use `gh api repos/...` for anything the built-in tools do not cover."],
  [/\bgh\s+pr\s+(create|merge)\b/, "`gh pr create` and `gh pr merge` do not work in cloud sessions. `npm run ship` opens and merges the pull request with calls that do."],
];
for (const [re, why] of DENY) if (re.test(cmd)) decide("deny", why);

// rm -r aimed at the project, the home folder or the filesystem root, however
// it is spelled or wrapped. The target is resolved the way the shell would
// resolve it, so ./ ~/ /* "$HOME"/ ./. a/.. and the rest all come out the same.
function wipes(raw) {
  let t = raw.replace(/["'\\]/g, "").replace(/\$\{?HOME\}?/g, "~").replace(/\*+/g, "");
  if (t === "~" || t.startsWith("~/")) t = t.slice(1);
  const kept = [];
  for (const part of t.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (kept.length === 0) return true; // climbs out of where it started
      kept.pop();
    } else kept.push(part);
  }
  return kept.length === 0; // nothing left: the root, the home folder or the project itself
}
const NOT_THE_RM_COMMAND = new Set(["git", "npm", "pnpm", "yarn", "docker", "gh"]);
const WIPE = "That would delete the project, the home folder or the whole disk. Name the specific path to remove.";
for (const segment of cmd.replace(/\\\n/g, " ").split(/&&|\|\||[;|\n]/)) {
  const words = segment.trim().split(/\s+/).filter(Boolean);
  const at = words.findIndex((w, i) => /^\\?(.*\/)?rm$/.test(w) && !NOT_THE_RM_COMMAND.has(words[i - 1]));
  if (at === -1) continue;
  const args = words.slice(at + 1);
  const recursive = args.some((a) => a === "--recursive" || /^-[a-zA-Z]*[rR][a-zA-Z]*$/.test(a));
  if (!recursive) continue;
  // Fed by xargs, the targets are whatever the pipe produces: unknowable here.
  if (words.slice(0, at).includes("xargs")) decide("deny", "A recursive delete fed by xargs removes whatever the pipe produces. List the paths, then remove them by name.");
  const dashdash = args.indexOf("--");
  const targets = dashdash === -1 ? args.filter((a) => !a.startsWith("-")) : args.slice(dashdash + 1);
  if (targets.some(wipes)) decide("deny", WIPE);
}

// Preview-first: going live is the owner's call, every time.
// Each part of a compound command is judged alone, and only the exact
// read-only form is exempt: anything else that reaches the ship script ships.
const CHECK_ONLY = /^(npm\s+run(-script)?\s+ship\s+--\s+--check-only|bash\s+(\.\/)?scripts\/ship\.sh\s+--check-only)$/;
const ships = cmd
  .split(/&&|\|\||[;|\n]/)
  .map((part) => part.trim())
  .some((part) => /\b((npm|pnpm|yarn)\s+(run(-script)?\s+)?ship|scripts\/ship\.sh)\b/.test(part) && !CHECK_ONLY.test(part));
if (ships) {
  let status = "";
  try {
    status = readFileSync(path.join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), "docs", "status.md"), "utf8");
  } catch {}
  if (/^Shipping mode:\s*preview first/im.test(status)) {
    decide("ask", "This project ships preview first. Approve only if you have looked at the preview and want this on the live site.");
  }
}
process.exit(0);
