#!/usr/bin/env node
// PreToolUse hook for Bash.
//   deny - the few commands that are hard to undo; each rule names the safe way
//   ask  - shipping to the live site once the project is in preview-first mode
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
  [/\bgit\s+push\b[^|;&]*(\s--force(-with-lease)?\b|\s-f\b)/, "Force pushes rewrite history other sessions rely on. Merge origin/main into the branch instead."],
  [/\bgit\s+push\b[^|;&]*\s(origin\s+)?(HEAD:)?(refs\/heads\/)?main(?![\w./-])/, "Nothing is pushed straight to main. `npm run ship` checks the work, merges it, and confirms it is live."],
  [/\bgit\s+(commit|push)\b[^|;&]*--no-verify\b/, "Checks are not skipped. Fix what the check reports."],
  [/\b(drop\s+(table|database|schema)|truncate\s+table?)\b/i, "Destructive database statements need the owner's yes in the conversation first, and belong in a numbered migration."],
  [/(^|[\s/"'=<>(])\.env(\.(?!example(?![\w.]))[\w.]+)?(?=$|[\s"';|&<>)])/, "Env files hold secrets and are not read, written or loaded from a session. Read .env.example for the names; values stay in Vercel."],
  [/\bgh\s+auth\s+login\b/, "GitHub is already connected through the session. Use `gh api repos/...` for anything the built-in tools do not cover."],
  [/\bgh\s+pr\s+(create|merge)\b/, "`gh pr create` and `gh pr merge` do not work in cloud sessions. `npm run ship` opens and merges the pull request with calls that do."],
];
for (const [re, why] of DENY) if (re.test(cmd)) decide("deny", why);

// rm -r aimed at the project, the home folder or the filesystem root, however
// it is spelled: ./  ~/  /*  "$HOME"  ..  *  and flags in any order or form.
const ROOTS = new Set(["", "/", "~", "$HOME", "${HOME}", ".", ".."]);
for (const segment of cmd.split(/&&|\|\||[;|\n]/)) {
  const words = segment.trim().split(/\s+/).filter(Boolean);
  while (words.length && /^(sudo|command|exec|time|nohup|\w+=\S*)$/.test(words[0])) words.shift();
  if (words[0] !== "rm" && !/\/rm$/.test(words[0] ?? "")) continue;
  const args = words.slice(1);
  const recursive = args.some((a) => /^--recursive$/.test(a) || /^-[a-zA-Z]*[rR][a-zA-Z]*$/.test(a));
  if (!recursive) continue;
  for (const raw of args.filter((a) => !a.startsWith("-"))) {
    const target = raw.replace(/^["']|["']$/g, "").replace(/\/?\*$/, "").replace(/\/+$/, "");
    const bare = raw.replace(/^["']|["']$/g, "");
    if (ROOTS.has(target) && !(target === "" && bare === "")) {
      decide("deny", "That would delete the project, the home folder or the whole disk. Name the specific path to remove.");
    }
  }
}

// Preview-first: going live is the owner's call, every time.
// Each part of a compound command is judged alone, and only the exact
// read-only form is exempt: anything else that reaches the ship script ships.
const CHECK_ONLY = /^(npm\s+run\s+ship\s+--\s+--check-only|bash\s+(\.\/)?scripts\/ship\.sh\s+--check-only)$/;
const ships = cmd
  .split(/&&|\|\||[;|\n]/)
  .map((part) => part.trim())
  .some((part) => /\b(npm\s+run\s+ship|scripts\/ship\.sh)\b/.test(part) && !CHECK_ONLY.test(part));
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
