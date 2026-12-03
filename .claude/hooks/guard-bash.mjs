#!/usr/bin/env node
// PreToolUse hook for Bash.
//   deny - the few commands that are hard to undo; each rule names the safe way
//   ask  - shipping to the live site once the project is in preview-first mode
//
// What this promises: the plain form of each dangerous command is stopped,
// whether it is written bare, with a path (/usr/bin/git), behind a wrapper
// (sudo, env, time, timeout), inside `bash -c "..."`, or as one part of a
// longer line. What it does not promise: to out-think a shell. A command can
// always be assembled some way no reader of text will recognise (a variable,
// an alias, a script written to disk and run). This is a seatbelt, not a
// sandbox. What contains the damage is that the session runs in a throwaway
// cloud machine and the project lives in GitHub, where every commit can be
// restored.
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
const projectDir = (process.env.CLAUDE_PROJECT_DIR || process.cwd()).replace(/\/+$/, "");
const WIPE = "That would delete the project, the home folder or the whole disk. Name the specific path to remove.";
const UNKNOWN_TARGETS = "A recursive delete whose targets come from another command removes whatever that command produces. List the paths, then remove them by name.";
const NO_MAIN = "Nothing is pushed straight to main. `npm run ship` checks the work, merges it, and confirms it is live.";

// ---- reading a command line --------------------------------------------------

const unquote = (w) => w.replace(/["']/g, "");
// A command's name without its folder or a leading backslash: /usr/bin/git -> git.
const nameOf = (w) => unquote(w ?? "").replace(/^\\/, "").replace(/^.*\//, "");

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
      .replace(/^(\S*\/)?(sudo|command|exec|time|nohup|env|npx)\s+((-\S+|\w+=\S*)\s+)*/, "")
      .replace(/^(\S*\/)?timeout\s+(-\S+\s+)*\S+\s+/, "");
  }
  return t;
}

// Every command on the line: the parts of a compound command, and the text
// handed to `bash -c`, `sh -c` or `eval`, which is a command line of its own.
function partsOf(text) {
  const line = text.replace(/\\\n/g, " ");
  const inner = [];
  for (const m of line.matchAll(/(?:^|[\s;&|(])(?:\S*\/)?(?:(?:ba|z|da)?sh\s+(?:-[a-zA-Z]+\s+)*-[a-zA-Z]*c|eval)\s+(["'])([\s\S]*?)\1/g)) {
    inner.push(...partsOf(m[2]));
  }
  return [...line.split(/&&|\|\||[;|\n]/).map(unwrap).filter(Boolean), ...inner];
}

// ---- what a delete target resolves to ---------------------------------------

// True when the path is the project, the home folder, the disk root, or the
// project's history. Resolved the way the shell would, so ./ ~/ /* "$HOME"/
// ./. a/.. $PWD and the project's own absolute path all come out the same.
// A glob that names a subset (*.log, *~, *.*) is a subset, not the folder.
function wipes(raw) {
  let t = unquote(raw).replace(/\\/g, "").replace(/\$\{?HOME\}?/g, "~").replace(/\$\{?PWD\}?/g, ".");
  if (t === projectDir || t.startsWith(projectDir + "/")) t = "." + t.slice(projectDir.length);
  if (t === "~" || t.startsWith("~/")) t = t.slice(1);
  const kept = [];
  for (const part of t.split("/")) {
    if (part === "" || part === "." || /^\*+$/.test(part)) continue; // "everything in here" is the folder itself
    if (part === "..") {
      if (kept.length === 0) return true; // climbs out of where it started
      kept.pop();
    } else kept.push(part);
  }
  if (kept.length === 1 && kept[0] === ".git") return true;
  return kept.length === 0;
}

const isRecursive = (args) => args.some((a) => a === "--recursive" || /^-[a-zA-Z]*[rR][a-zA-Z]*$/.test(a));

// ---- the rules, applied to each command ---------------------------------------

const parts = partsOf(cmd);

for (const seg of parts) {
  const words = seg.split(/\s+/);
  const bare = unquote(seg);
  const name = nameOf(words[0]);
  const args = words.slice(1);

  if (name === "git") {
    const rest = unquote(args.join(" "));
    const verb = (rest.match(/^(?:-[cC]\s+\S+\s+|--?[a-zA-Z][\w-]*(?:=\S+)?\s+)*([a-z][a-z-]*)/) ?? [])[1];
    if ((verb === "commit" || verb === "push") && /(^|\s)--no-verify\b/.test(rest)) {
      deny("Checks are not skipped. Fix what the check reports.");
    }
    if (verb === "push") {
      if (/(^|\s)(--force(-with-lease)?|-[a-zA-Z]*f[a-zA-Z]*|--mirror)(\s|=|$)|\s\+\S/.test(rest)) {
        deny("Force pushes rewrite history other sessions rely on. Merge origin/main into the branch instead.");
      }
      if (/[\s:](refs\/heads\/)?main(?![\w./-])|\s--all\b/.test(rest)) deny(NO_MAIN);
    }
    // git commit only records words, and `git rm` is git's own, undoable, delete.
    continue;
  }

  if (name === "gh") {
    if (/^auth\s+login\b/.test(unquote(args.join(" ")))) {
      deny("GitHub is already connected through the session. Use `gh api repos/...` for anything the built-in tools do not cover.");
    }
    if (/^pr\s+(create|merge)\b/.test(unquote(args.join(" ")))) {
      deny("`gh pr create` and `gh pr merge` do not work in cloud sessions. `npm run ship` opens and merges the pull request with calls that do.");
    }
  }

  // Destructive SQL, only where a database client is being run.
  if ((["psql", "pg_restore", "pgcli", "neonctl", "neon"].includes(name) || /DATABASE_URL/.test(bare)) &&
      /\b(drop\s+(table|database|schema|view|materialized\s+view|type|index|sequence)\b|truncate\b|delete\s+from\s+\S+\s*($|[;)]))/i.test(bare)) {
    deny("Destructive database statements need the owner's yes in the conversation first, and belong in a numbered migration.");
  }

  // Env files: not read, written or loaded. A search pattern and the text an
  // echo prints are words, not files; where the text is sent is a file.
  {
    let files = args;
    if (name === "grep" || name === "rg") {
      // Drop the pattern, keep the files searched. With -e the pattern follows
      // the flag; without it the pattern is the first plain argument.
      const explicit = files.some((a) => /^(-[a-zA-Z]*e|--regexp)$/.test(a));
      const first = files.findIndex((a) => !a.startsWith("-"));
      files = files.filter((a, j) =>
        explicit ? !/^(-[a-zA-Z]*e|--regexp)$/.test(files[j - 1] ?? "") : j !== first,
      );
    } else if (name === "echo" || name === "printf") {
      const out = [];
      files.forEach((a, j) => {
        if (/^\d*>>?$/.test(a)) out.push(files[j + 1] ?? "");
        else if (/^\d*>>?./.test(a)) out.push(a.replace(/^\d*>>?/, ""));
      });
      files = out;
    }
    const isEnvFile = (w) => {
      const base = unquote(w).replace(/^[<>]+/, "").replace(/^.*\//, "");
      return /^\.env(\*|\.[\w.*]+)?$/.test(base) && base !== ".env.example";
    };
    if (files.some(isEnvFile)) {
      deny("Env files hold secrets and are not read, written or loaded from a session. Read .env.example for the names; values stay in Vercel.");
    }
  }

  // Recursive deletes: rm run directly, or handed its targets by xargs.
  const rmAt = words.findIndex((w) => nameOf(w) === "rm");
  if (rmAt !== -1 && name !== "find" && !["npm", "pnpm", "yarn", "docker"].includes(name)) {
    const rmArgs = words.slice(rmAt + 1);
    if (isRecursive(rmArgs)) {
      if (words.slice(0, rmAt).some((w) => nameOf(w) === "xargs")) deny(UNKNOWN_TARGETS);
      const dashdash = rmArgs.indexOf("--");
      const targets = dashdash === -1 ? rmArgs.filter((a) => !a.startsWith("-")) : rmArgs.slice(dashdash + 1);
      if (targets.some(wipes)) deny(WIPE);
    }
  }

  // find that deletes, or runs rm, across the project with nothing narrowing it.
  if (name === "find") {
    let i = 0;
    while (i < args.length && /^-[HLPDO]/.test(args[i])) i += 1; // find's own leading options
    const roots = [];
    while (i < args.length && !/^[-(!]/.test(args[i])) roots.push(args[i++]);
    if (roots.length === 0) roots.push(".");
    const expr = unquote(args.slice(i).join(" "));
    const deletes = /(^|\s)-delete\b/.test(expr) || /(^|\s)-(exec|execdir|ok)\s+(\S*\/)?rm\b/.test(expr);
    const narrowed = /(^|\s)-(i?name|i?path|i?wholename|i?regex|newer|mtime|mmin|size|empty)\b/.test(expr);
    if (deletes && !narrowed && roots.some(wipes)) deny(WIPE);
  }
}

// ---- preview-first: going live is the owner's call, every time ----------------

// Only the exact read-only form is exempt. Anything else that reaches the ship
// script ships, however it is invoked.
const CHECK_ONLY = /^((\S*\/)?npm\s+run(-script)?\s+ship\s+--\s+--check-only|((\S*\/)?bash\s+)?(\.\/)?scripts\/ship\.sh\s+--check-only)$/;
const ships = parts.some((seg) => {
  const words = seg.split(/\s+/);
  const name = nameOf(words[0]);
  const rest = unquote(words.slice(1).join(" "));
  const runsIt =
    name === "ship.sh" ||
    (["npm", "pnpm", "yarn", "node", "bash", "sh", "zsh"].includes(name) && /(^|[\s/])ship(\.sh)?(\s|$|[)}])/.test(rest));
  return runsIt && !CHECK_ONLY.test(seg);
});
if (ships) {
  let status = "";
  try {
    status = readFileSync(path.join(projectDir, "docs", "status.md"), "utf8");
  } catch {}
  if (/^Shipping mode:\s*preview first/im.test(status)) {
    decide("ask", "This project ships preview first. Approve only if you have looked at the preview and want this on the live site.");
  }
}
process.exit(0);
