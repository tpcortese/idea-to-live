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

const deny = (why) => decide("deny", why);
const WIPE = "That would delete the project, the home folder or the whole disk. Name the specific path to remove.";
const NOT_THE_RM_COMMAND = new Set(["git", "npm", "pnpm", "yarn", "docker", "gh"]);
const projectDir = (process.env.CLAUDE_PROJECT_DIR || process.cwd()).replace(/\/+$/, "");

// Does this rm target resolve to the project, the home folder or the disk root?
// Resolved the way the shell would, so ./ ~/ /* "$HOME"/ ./. a/.. $PWD and the
// project's own absolute path all come out the same.
function wipes(raw) {
  let t = raw.replace(/["'\\]/g, "").replace(/\$\{?HOME\}?/g, "~").replace(/\$\{?PWD\}?/g, ".").replace(/\*+/g, "");
  if (t === projectDir || t.startsWith(projectDir + "/")) t = "." + t.slice(projectDir.length);
  if (t === "~" || t.startsWith("~/")) t = t.slice(1);
  const kept = [];
  for (const part of t.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (kept.length === 0) return true; // climbs out of where it started
      kept.pop();
    } else kept.push(part);
  }
  if (kept.length === 1 && kept[0] === ".git") return true; // the project's whole history
  return kept.length === 0; // nothing left: the root, the home folder or the project itself
}

// The command a part really runs, with what is wrapped around it taken off:
// VAR=x, sudo, time, timeout 600, env, npx, nohup, "then", an opening bracket.
function unwrap(part) {
  let t = part.trim();
  for (let before = ""; before !== t; ) {
    before = t;
    t = t
      .replace(/^[({!]\s*/, "")
      .replace(/^(then|do|else|elif)\s+/, "")
      .replace(/^\w+=\S*\s+/, "")
      .replace(/^(sudo|command|exec|time|nohup|env|npx)\s+((-\S+|\w+=\S*)\s+)*/, "")
      .replace(/^timeout\s+(-\S+\s+)*\S+\s+/, "");
  }
  return t;
}

// Each part of a compound command is judged alone, by what it runs. A commit
// message or a search pattern may mention "drop", "truncate", "main" or
// ".env*" freely: words are only dangerous to the command that acts on them.
for (const part of cmd.replace(/\\\n/g, " ").split(/&&|\|\||[;|\n]/)) {
  const seg = unwrap(part);
  if (!seg) continue;
  const bare = seg.replace(/["']/g, ""); // the same words with the quotes taken off
  const words = seg.split(/\s+/);
  const isGit = /^git\b/.test(seg);
  const gitVerb = isGit ? (bare.match(/\bgit\s+(?:-[cC]\s+\S+\s+|--\S+\s+)*([a-z-]+)/) ?? [])[1] : undefined;

  if (isGit && (gitVerb === "commit" || gitVerb === "push") && /\s--no-verify\b/.test(bare)) {
    deny("Checks are not skipped. Fix what the check reports.");
  }
  if (gitVerb === "push") {
    if (/\s(--force(-with-lease)?|-[a-zA-Z]*f[a-zA-Z]*|--mirror)(\s|=|$)|\s\+\S/.test(bare)) {
      deny("Force pushes rewrite history other sessions rely on. Merge origin/main into the branch instead.");
    }
    if (/[\s:](refs\/heads\/)?main(?![\w./-])|\s--all\b/.test(bare)) {
      deny("Nothing is pushed straight to main. `npm run ship` checks the work, merges it, and confirms it is live.");
    }
  }
  // Everything below is about commands that act; a commit only records words.
  if (gitVerb === "commit") continue;

  if (/\bgh\s+auth\s+login\b/.test(bare)) {
    deny("GitHub is already connected through the session. Use `gh api repos/...` for anything the built-in tools do not cover.");
  }
  if (/\bgh\s+pr\s+(create|merge)\b/.test(bare)) {
    deny("`gh pr create` and `gh pr merge` do not work in cloud sessions. `npm run ship` opens and merges the pull request with calls that do.");
  }

  // Destructive SQL, only where a database client is being run.
  if (/\b(psql|pg_restore|pgcli|neonctl|neon)\b|DATABASE_URL/.test(bare) &&
      /\b(drop\s+(table|database|schema|view|materialized\s+view|type|index|sequence)\b|truncate\b|delete\s+from\s+\S+\s*($|[;)]))/i.test(bare)) {
    deny("Destructive database statements need the owner's yes in the conversation first, and belong in a numbered migration.");
  }

  // Env files: not read, written or loaded. (Listing the pattern in .gitignore is fine.)
  if (!/\.gitignore\b/.test(bare) && !/^(grep|rg)\b.*\s(app|lib|scripts|docs|components)\b/.test(bare) &&
      /(^|[\s/=<>(])\.env(\*|\.(?!example(?![\w.*]))[\w.*]+)?(?=$|[\s;|&<>)])/.test(bare)) {
    deny("Env files hold secrets and are not read, written or loaded from a session. Read .env.example for the names; values stay in Vercel.");
  }

  // Recursive deletes.
  const at = words.findIndex((w, i) => /^\\?(.*\/)?rm$/.test(w) && !NOT_THE_RM_COMMAND.has(words[i - 1]));
  if (at !== -1) {
    const args = words.slice(at + 1);
    if (args.some((a) => a === "--recursive" || /^-[a-zA-Z]*[rR][a-zA-Z]*$/.test(a))) {
      // Fed by xargs, the targets are whatever the pipe produces: unknowable here.
      if (words.slice(0, at).includes("xargs")) {
        deny("A recursive delete fed by xargs removes whatever the pipe produces. List the paths, then remove them by name.");
      }
      const dashdash = args.indexOf("--");
      const targets = dashdash === -1 ? args.filter((a) => !a.startsWith("-")) : args.slice(dashdash + 1);
      if (targets.some(wipes)) deny(WIPE);
    }
  }
  // find <the project> -delete with nothing narrowing it down.
  if (/^find\b/.test(bare) && /\s-delete\b/.test(bare) && wipes(words[1] ?? ".") &&
      !/\s-(i?name|i?path|i?regex|type|newer|mtime|mmin|size|empty)\b/.test(bare)) deny(WIPE);
}

// Preview-first: going live is the owner's call, every time.
// Each part of a compound command is judged alone, and only the exact
// read-only form is exempt: anything else that reaches the ship script ships.
// Only the exact read-only form is exempt: anything else that reaches the ship
// script ships, however it is invoked.
const CHECK_ONLY = /^(npm\s+run(-script)?\s+ship\s+--\s+--check-only|(bash\s+)?(\.\/)?scripts\/ship\.sh\s+--check-only)$/;
const SHIPS = /^((npm|pnpm|yarn|node|bash|sh)\b.*\bship(\.sh)?(\s|$|[)}])|(\.\/)?(scripts\/)?ship\.sh(\s|$|[)}]))/;
const ships = cmd
  .replace(/\\\n/g, " ")
  .split(/&&|\|\||[;|\n]/)
  .map(unwrap)
  .some((part) => SHIPS.test(part) && !CHECK_ONLY.test(part));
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
