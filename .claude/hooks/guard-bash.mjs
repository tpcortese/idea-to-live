#!/usr/bin/env node
// PreToolUse hook for Bash.
//   deny - the few commands that are hard to undo; each rule names the safe way
//   ask  - shipping to the live site once the project is in preview-first mode
//
// How it reads: the command line is split the way a shell splits it, so quotes,
// heredocs and escapes are respected. A commit message or a search pattern is
// one word of text, never a command. Each command is then judged by its name
// (without its folder) and its arguments, after wrappers such as sudo, env,
// time and timeout are taken off. Text handed to `bash -c`, `eval`, `$( )`,
// backticks or a heredoc feeding a shell is read as a command line of its own.
//
// What this promises: the plain form of each dangerous command is stopped,
// written bare, with a path, behind a wrapper, inside `bash -c`, in a subshell,
// or as one part of a longer line.
// What it does not promise: to out-think a shell. A command assembled from a
// variable, an alias, a glob that happens to match, or a script written to disk
// and then run is invisible to any reader of text. This is a seatbelt, not a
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

let cmd;
try {
  cmd = JSON.parse(readFileSync(0, "utf8"))?.tool_input?.command;
} catch {
  decide("deny", "guard-bash could not read its input, so it refused the command.");
}
if (cmd === undefined || cmd === null || cmd === "") process.exit(0);
if (typeof cmd !== "string") decide("deny", "guard-bash was given a command that is not text, so it refused it.");

const deny = (why) => decide("deny", why);
const projectDir = (process.env.CLAUDE_PROJECT_DIR || process.cwd()).replace(/\/+$/, "");
const WIPE = "That would delete the project, the home folder or the whole disk. Name the specific path to remove.";
const UNKNOWN_TARGETS = "A recursive delete whose targets come from another command removes whatever that command produces. List the paths, then remove them by name.";
const NO_MAIN = "Nothing is pushed straight to main. `npm run ship` checks the work, merges it, and confirms it is live.";
const NO_FORCE = "Force pushes rewrite history other sessions rely on. Merge origin/main into the branch instead.";
const NO_ENV = "Env files hold secrets and are not read, written or loaded from a session. Read .env.example for the names; values stay in Vercel.";
const NO_SQL = "Destructive database statements need the owner's yes in the conversation first, and belong in a numbered migration.";

// ---- splitting a command line the way a shell does ----------------------------

// Returns the commands on the line. Each command is a list of words:
//   { text, quoted, redirect }  text has its quotes and escapes resolved
// plus `stdin`, the text of a heredoc or here-string fed to it, if any.
// Text inside $( ) and backticks is split too and its commands are appended.
function split(source) {
  const commands = [];
  let words = [];
  let cur = null; // the word being built
  let redirectNext = false;
  let pendingHeredocs = [];
  let stdin = "";

  const startWord = () => (cur ??= { text: "", quoted: false, redirect: redirectNext });
  const endWord = () => {
    if (cur) {
      words.push(cur);
      cur = null;
      redirectNext = false;
    }
  };
  const endCommand = () => {
    endWord();
    if (words.length) commands.push({ words, stdin });
    words = [];
    stdin = "";
    redirectNext = false;
  };
  // Finds the end of a $( ... ) or ( ... ) starting just after the opening bracket.
  const closing = (from) => {
    let depth = 1;
    for (let j = from; j < source.length; j += 1) {
      const c = source[j];
      if (c === "\\") j += 1;
      else if (c === "'") { j = source.indexOf("'", j + 1); if (j === -1) return source.length; }
      else if (c === "(") depth += 1;
      else if (c === ")") { depth -= 1; if (depth === 0) return j; }
    }
    return source.length;
  };
  const nested = (text) => commands.push(...split(text));

  for (let i = 0; i < source.length; i += 1) {
    const c = source[i];
    const next = source[i + 1];

    if (c === "\\") {
      if (next === "\n") { i += 1; continue; }
      startWord().text += next ?? "";
      i += 1;
    } else if (c === "'") {
      const end = source.indexOf("'", i + 1);
      const stop = end === -1 ? source.length : end;
      startWord().text += source.slice(i + 1, stop);
      cur.quoted = true;
      i = stop;
    } else if (c === '"') {
      startWord().quoted = true;
      let j = i + 1;
      for (; j < source.length && source[j] !== '"'; j += 1) {
        if (source[j] === "\\" && /["\\$`\n]/.test(source[j + 1] ?? "")) { j += 1; cur.text += source[j] === "\n" ? "" : source[j]; }
        else if (source[j] === "$" && source[j + 1] === "(") { const e = closing(j + 2); nested(source.slice(j + 2, e)); cur.text += "$()"; j = e; }
        else if (source[j] === "`") { const e = source.indexOf("`", j + 1); const s = e === -1 ? source.length : e; nested(source.slice(j + 1, s)); cur.text += "$()"; j = s; }
        else cur.text += source[j];
      }
      i = j;
    } else if (c === "$" && next === "(") {
      const e = closing(i + 2);
      nested(source.slice(i + 2, e));
      startWord().text += "$()";
      i = e;
    } else if (c === "`") {
      const e = source.indexOf("`", i + 1);
      const s = e === -1 ? source.length : e;
      nested(source.slice(i + 1, s));
      startWord().text += "$()";
      i = s;
    } else if (c === "<" && next === "<" && source[i + 2] === "<") {
      // here-string: the next word is fed to the command as input
      endWord();
      i += 2;
      const rest = split(source.slice(i + 1).split("\n")[0]);
      stdin += (rest[0]?.words[0]?.text ?? "") + "\n";
      const m = source.slice(i + 1).match(/^\s*("[^"]*"|'[^']*'|\S+)/);
      i += m ? m[0].length : 0;
    } else if (c === "<" && next === "<") {
      endWord();
      const m = source.slice(i + 2).match(/^-?\s*(["']?)([\w.-]+)\1/);
      if (m) {
        pendingHeredocs.push({ tag: m[2], strip: source[i + 2] === "-" });
        i += 1 + m[0].length;
      } else i += 1;
    } else if (c === ">" || c === "<") {
      // a redirect: an fd number or & just before it is part of the operator
      if (cur && /^(\d+|&)$/.test(cur.text) && !cur.quoted) cur = null;
      else endWord();
      if (c === ">" && next === ">") i += 1;
      if (source[i + 1] === "&") {
        i += 1;
        while (/[\d-]/.test(source[i + 1] ?? "")) i += 1; // 2>&1 names no file
      } else redirectNext = true;
    } else if (c === "\n") {
      endCommand();
      // heredoc bodies start on the line after the command that opened them
      for (const h of pendingHeredocs) {
        const lines = [];
        let j = i + 1;
        for (;;) {
          const eol = source.indexOf("\n", j);
          const line = source.slice(j, eol === -1 ? source.length : eol);
          j = eol === -1 ? source.length : eol + 1;
          if ((h.strip ? line.replace(/^\t+/, "") : line) === h.tag || eol === -1 && line === "") { break; }
          lines.push(line);
          if (eol === -1) break;
        }
        const last = commands[commands.length - 1];
        if (last) last.stdin += lines.join("\n") + "\n";
        i = j - 1;
      }
      pendingHeredocs = [];
    } else if (c === ";" || c === "|" || c === "&" || c === "(" || c === ")") {
      if (c === "&" && next === ">") { startWord().text += "&"; continue; } // &> is a redirect
      endCommand();
      if ((c === "&" && next === "&") || (c === "|" && (next === "|" || next === "&"))) i += 1;
    } else if (/\s/.test(c)) {
      endWord();
    } else {
      startWord().text += c;
    }
  }
  endCommand();
  return commands;
}

// ---- reading one command -------------------------------------------------------

// A command's name without its folder: /usr/bin/git -> git.
const nameOf = (w) => (w?.text ?? "").replace(/^.*\//, "");
const SHELLS = new Set(["sh", "bash", "zsh", "dash"]);
const KEYWORDS = new Set(["then", "do", "else", "elif", "if", "while", "until", "!", "{", "}", "fi", "done", "esac"]);

// Takes wrappers off the front: VAR=x, sudo -u root, env -i A=b, time,
// timeout -k 5 600, nohup, command, exec, npx, and shell keywords.
function unwrap(words) {
  let w = words.filter((x) => !x.redirect);
  for (let changed = true; changed && w.length; ) {
    changed = true;
    const n = nameOf(w[0]);
    if (KEYWORDS.has(w[0].text) && !w[0].quoted) w = w.slice(1);
    else if (/^\w+=/.test(w[0].text) && !w[0].quoted) w = w.slice(1);
    else if (["sudo", "command", "exec", "time", "nohup", "env", "npx", "nice", "stdbuf"].includes(n)) {
      let i = 1;
      while (i < w.length) {
        if (n === "sudo" && /^-[ugUhp]$/.test(w[i].text)) i += 2;
        else if (n === "env" && /^-[uC]$/.test(w[i].text)) i += 2;
        else if (n === "nice" && w[i].text === "-n") i += 2;
        else if (/^-/.test(w[i].text) || (/^\w+=/.test(w[i].text) && (n === "env" || n === "sudo"))) i += 1;
        else break;
      }
      w = w.slice(i);
    } else if (n === "timeout") {
      let i = 1;
      while (i < w.length && /^-/.test(w[i].text)) i += /^-[ks]$/.test(w[i].text) ? 2 : 1;
      w = w.slice(i + 1); // then the duration
    } else changed = false;
  }
  return w;
}

// True when the path is the project, the home folder, the disk root, or the
// project's history. Resolved the way the shell would, so ./ ~/ /* "$HOME"/
// ./. a/.. $PWD and the project's own absolute path all come out the same.
// "*" and ".*" mean everything in the folder; a glob that names a subset
// (*.log, *~, *.*) is a subset.
function wipes(raw) {
  let t = raw.replace(/\$\{?HOME\}?/g, "~").replace(/\$\{?PWD\}?/g, ".");
  if (t === projectDir || t.startsWith(projectDir + "/")) t = "." + t.slice(projectDir.length);
  if (t === "~" || t.startsWith("~/")) t = t.slice(1);
  const kept = [];
  for (const part of t.split("/")) {
    if (part === "" || part === "." || /^\.?\*+$/.test(part)) continue;
    if (part === "..") {
      if (kept.length === 0) return true; // climbs out of where it started
      kept.pop();
    } else kept.push(part);
  }
  if (kept.length === 1 && kept[0] === ".git") return true;
  return kept.length === 0;
}

const isEnvFile = (word) => {
  let t = word.text;
  if (/\s/.test(t)) return false; // a sentence, not a file name
  if (/^--?[\w-]+=/.test(t)) t = t.replace(/^--?[\w-]+=/, ""); // --env-file=.env.local
  const base = t.replace(/^.*\//, "");
  return /^\.env(\*|\..+)?$/.test(base) && base !== ".env.example";
};

const currentBranch = () => {
  try {
    return readFileSync(path.join(projectDir, ".git", "HEAD"), "utf8").match(/^ref: refs\/heads\/(.+)$/m)?.[1] ?? "";
  } catch {
    return "";
  }
};

const DESTRUCTIVE_SQL = /\b(drop\s+(table|database|schema|view|materialized\s+view|type|index|sequence)\b|truncate\b)/i;
const destroysRows = (sql) =>
  DESTRUCTIVE_SQL.test(sql) || sql.split(";").some((s) => /^\s*delete\s+from\b/i.test(s) && !/\bwhere\b/i.test(s));

let wouldShip = false;

function judge(command) {
  const all = command.words;
  // A redirect names a file whatever the command is.
  if (all.some((w) => w.redirect && isEnvFile(w))) deny(NO_ENV);

  const w = unwrap(all);
  if (!w.length) return;
  const name = nameOf(w[0]);
  const args = w.slice(1);
  const texts = args.map((a) => a.text);
  const flags = args.filter((a) => !a.quoted && a.text.startsWith("-")).map((a) => a.text);

  // Text handed to a shell is a command line of its own.
  if (SHELLS.has(name)) {
    const c = args.findIndex((a) => /^-[a-zA-Z]*c[a-zA-Z]*$/.test(a.text));
    if (c !== -1 && args[c + 1]) split(args[c + 1].text).forEach(judge);
    if (command.stdin && c === -1 && !args.some((a) => !a.text.startsWith("-"))) split(command.stdin).forEach(judge);
  }
  if (name === "eval") split(texts.join(" ")).forEach(judge);

  if (name === "git") {
    let i = 0;
    while (i < args.length && args[i].text.startsWith("-")) i += /^(-C|-c|--git-dir|--work-tree|--namespace)$/.test(args[i].text) ? 2 : 1;
    const verb = args[i]?.text;
    const rest = args.slice(i + 1);
    const restFlags = rest.filter((a) => !a.quoted && a.text.startsWith("-")).map((a) => a.text);
    if (verb === "commit") {
      if (restFlags.some((f) => f === "--no-verify" || /^-[a-zA-Z]*n[a-zA-Z]*$/.test(f))) deny("Checks are not skipped. Fix what the check reports.");
      return; // the rest of a commit is words
    }
    if (verb === "push") {
      if (restFlags.includes("--no-verify")) deny("Checks are not skipped. Fix what the check reports.");
      const refs = rest.filter((a) => !a.text.startsWith("-")).map((a) => a.text);
      if (restFlags.some((f) => /^(--force(-with-lease)?(=.*)?|--mirror|-[a-zA-Z]*f[a-zA-Z]*)$/.test(f)) || refs.some((r) => r.startsWith("+"))) deny(NO_FORCE);
      if (restFlags.includes("--all")) deny(NO_MAIN);
      const dests = refs.slice(1).map((r) => r.replace(/^\+/, "").replace(/^.*:/, "").replace(/^refs\/heads\//, ""));
      if (dests.includes("main")) deny(NO_MAIN);
      // No branch named, or HEAD: the push goes to the branch we are on.
      if ((dests.length === 0 || dests.some((d) => d === "HEAD" || d === "@")) && currentBranch() === "main") deny(NO_MAIN);
    }
    if (args.some(isEnvFile)) deny(NO_ENV);
    return; // `git rm` is git's own, undoable, delete
  }

  if (name === "gh") {
    if (texts[0] === "auth" && texts[1] === "login") {
      deny("GitHub is already connected through the session. Use `gh api repos/...` for anything the built-in tools do not cover.");
    }
    if (texts[0] === "pr" && (texts[1] === "create" || texts[1] === "merge")) {
      deny("`gh pr create` and `gh pr merge` do not work in cloud sessions. `npm run ship` opens and merges the pull request with calls that do.");
    }
  }

  // Destructive SQL, where a database client is being run (directly, or
  // through something like `docker exec db psql`).
  if (w.some((x) => ["psql", "pg_restore", "pgcli", "neonctl"].includes(nameOf(x)))) {
    if (args.some((a) => destroysRows(a.text)) || destroysRows(command.stdin)) deny(NO_SQL);
  }

  // Env files. A search pattern and the text an echo prints are words; every
  // other argument that names an env file is a file.
  {
    let files = args;
    if (name === "grep" || name === "rg" || name === "ag") {
      // Drop the search pattern and keep everything else: the files searched,
      // and the value of a flag such as -g '.env*', which names files too.
      const PATTERN_FLAG = /^(-[a-zA-Z]*e|--regexp)$/;
      const VALUE_FLAG = /^(-[gfABCmtT]|--glob|--iglob|--file|--type|--type-not|--include|--exclude|--exclude-dir|--max-count|--context)$/;
      const explicit = files.some((a) => PATTERN_FLAG.test(a.text));
      const first = files.findIndex((a, j) => !a.text.startsWith("-") && !VALUE_FLAG.test(files[j - 1]?.text ?? ""));
      files = files.filter((a, j) => (explicit ? !PATTERN_FLAG.test(files[j - 1]?.text ?? "") : j !== first));
    } else if (name === "echo" || name === "printf") files = [];
    if (files.some(isEnvFile)) deny(NO_ENV);
  }

  // Recursive deletes.
  const recursive = (list) => list.some((a) => !a.quoted && (a.text === "--recursive" || /^-[a-zA-Z]*[rR][a-zA-Z]*$/.test(a.text)));
  const targetsOf = (list) => {
    const dd = list.findIndex((a) => a.text === "--");
    return (dd === -1 ? list.filter((a) => !a.text.startsWith("-")) : list.slice(dd + 1)).map((a) => a.text);
  };
  if (name === "rm" && recursive(args) && targetsOf(args).some(wipes)) deny(WIPE);

  if (name === "xargs") {
    let i = 0;
    let placeholder = "";
    while (i < args.length && args[i].text.startsWith("-")) {
      const f = args[i].text;
      if (/^-I/.test(f)) placeholder = f.length > 2 ? f.slice(2) : args[i + 1]?.text ?? "{}";
      i += /^-[IiLnPsEd]$/.test(f) ? 2 : 1;
    }
    const inner = args.slice(i);
    if (nameOf(inner[0]) === "rm" && recursive(inner.slice(1))) {
      const named = targetsOf(inner.slice(1));
      // Safe only when every target is a named place with the piped name inside it.
      const anchored = placeholder && named.length && named.every((t) => t.includes(placeholder) && !wipes(t.split(placeholder).join("x")) && !wipes(t.split(placeholder)[0] || "."));
      if (!anchored) deny(UNKNOWN_TARGETS);
    } else if (inner.length) judge({ words: inner, stdin: "" });
  }

  // find that deletes, or runs rm, across the project with nothing narrowing it.
  if (name === "find") {
    let i = 0;
    while (i < args.length && /^-[HLPDO]/.test(args[i].text)) i += 1; // find's own leading options
    const roots = [];
    while (i < args.length && !/^[-(!]/.test(args[i].text)) roots.push(args[i++].text);
    if (roots.length === 0) roots.push(".");
    const expr = args.slice(i).map((a) => a.text);
    const execAt = expr.findIndex((t) => /^-(exec|execdir|ok|okdir)$/.test(t));
    const deletes = expr.includes("-delete") || (execAt !== -1 && /^(.*\/)?rm$/.test(expr[execAt + 1] ?? ""));
    const narrowed = expr.some((t) => /^-(i?name|i?path|i?wholename|i?regex|newer|mtime|mmin|size|empty)$/.test(t));
    if (deletes && !narrowed && roots.some(wipes)) deny(WIPE);
  }

  // Does this command run the ship script for real?
  {
    let scriptArgs = null;
    if (name === "ship.sh") scriptArgs = texts;
    else if (SHELLS.has(name) && !flags.some((f) => /^-[a-zA-Z]*n[a-zA-Z]*$/.test(f))) {
      // a script file named as an argument; text given to -c was judged above
      const at = flags.some((f) => /^-[a-zA-Z]*c[a-zA-Z]*$/.test(f)) ? -1 : args.findIndex((a) => !/\s/.test(a.text) && nameOf(a) === "ship.sh");
      if (at !== -1) scriptArgs = texts.slice(at + 1);
    } else if (["npm", "pnpm", "yarn", "bun"].includes(name)) {
      const run = texts.findIndex((t) => t === "run" || t === "run-script");
      const at = run !== -1 ? run + 1 : name === "npm" ? -1 : texts.findIndex((t) => !t.startsWith("-"));
      if (at !== -1 && texts[at] === "ship") scriptArgs = texts.slice(at + 1).filter((t, j) => !(j === 0 && t === "--"));
    } else if (name === "node") {
      const run = texts.indexOf("--run");
      if (run !== -1 && texts[run + 1] === "ship") scriptArgs = texts.slice(run + 2).filter((t, j) => !(j === 0 && t === "--"));
    }
    if (scriptArgs && !(scriptArgs.length === 1 && scriptArgs[0] === "--check-only")) wouldShip = true;
  }
}

split(cmd).forEach(judge);

// Preview-first: going live is the owner's call, every time.
if (wouldShip) {
  let status = "";
  try {
    status = readFileSync(path.join(projectDir, "docs", "status.md"), "utf8");
  } catch {}
  if (/^Shipping mode:\s*preview first/im.test(status)) {
    decide("ask", "This project ships preview first. Approve only if you have looked at the preview and want this on the live site.");
  }
}
process.exit(0);
