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
// backticks, a heredoc feeding a shell, or echo/printf/cat piped into a shell
// is read as a command line of its own. A shell that reads a pipe straight
// from cat of a file, another program, a group, or printf formats and escapes
// is refused, since that text cannot be read here. Text that reaches a shell
// by other routes is not followed: `$( )` inside the text given to -c or eval,
// <( ) and >( ), source, a shell later inside a group after the pipe, or
// xargs running a shell.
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
//
// For whoever maintains this kit: known routes this reader does not follow,
// none of which an ordinary command uses: `$( )` inside -c or eval text;
// <( ), >( ), source and `.`; a shell later inside a group after a pipe;
// xargs running a shell; sudo -s or su reading stdin; $'...' quoting; bash +c;
// dash's sh -cs; /dev/./stdin; abbreviated xargs long options and wrappers
// inside xargs; wrappers' long options; ksh and busybox sh;
// `bash -posix -c -- '...'`; xargs items from a group, $( ), printf formats or
// a file. Each
// is a small rule; together they are a shell parser. The rule since the
// Bugbot rounds on PRs #5-#10: fix a finding only if it is a regression (an
// earlier version refused it and this one does not); leave the rest here.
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

// Returns the commands on the line. Each command is
//   { words: [{ text, quoted, redirect }], stdin, pipedFrom }
// where a word's text has its quotes and escapes resolved, stdin is the text of
// a heredoc or here-string fed to the command, and pipedFrom is the command
// whose output it reads. Text inside $( ) and backticks is read by this same
// function, so quotes, heredocs and comments mean the same thing at any depth.
function split(source) {
  return lex(source, 0, false).commands;
}

function lex(source, from, untilParen) {
  const commands = [];
  let current = { words: [], stdin: "", pipedFrom: null };
  let cur = null; // the word being built
  let redirectNext = false;
  let hereStringNext = false;
  let pendingHeredocs = [];
  let pipeNext = null;

  const startWord = () => (cur ??= { text: "", quoted: false, redirect: redirectNext });
  const endWord = () => {
    if (!cur) return;
    if (hereStringNext) current.stdin += cur.text + "\n";
    else current.words.push(cur);
    cur = null;
    redirectNext = false;
    hereStringNext = false;
  };
  const endCommand = (piped) => {
    endWord();
    const finished = current;
    if (finished.words.length) {
      finished.pipedFrom = pipeNext;
      commands.push(finished);
    }
    // A pipe from something with no words of its own, such as `( ... ) |`,
    // feeds text this reader cannot see: it is marked as such, not dropped.
    pipeNext = piped ? (finished.words.length ? finished : { words: [], stdin: "" }) : null;
    current = { words: [], stdin: "", pipedFrom: null };
    redirectNext = false;
    hereStringNext = false;
  };
  const substitution = (start) => {
    const inner = lex(source, start, true);
    commands.push(...inner.commands);
    return inner.end; // index of the closing bracket
  };
  const backticks = (start) => {
    let e = start;
    while (e < source.length && source[e] !== "`") e += source[e] === "\\" ? 2 : 1;
    commands.push(...lex(source.slice(start, e), 0, false).commands);
    return e;
  };

  let i = from;
  for (; i < source.length; i += 1) {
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
        else if (source[j] === "$" && source[j + 1] === "(" && source[j + 2] !== "(") { const word = cur; cur = null; j = substitution(j + 2); cur = word; cur.text += "$()"; }
        else if (source[j] === "`") { const word = cur; cur = null; j = backticks(j + 1); cur = word; cur.text += "$()"; }
        else cur.text += source[j];
      }
      i = j;
    } else if (c === "$" && next === "(" && source[i + 2] === "(") {
      // arithmetic: no commands inside
      const e = source.indexOf("))", i + 3);
      startWord().text += "$(())";
      i = e === -1 ? source.length : e + 1;
    } else if (c === "$" && next === "(") {
      const word = startWord();
      cur = null;
      i = substitution(i + 2);
      cur = word;
      cur.text += "$()";
    } else if (c === "`") {
      const word = startWord();
      cur = null;
      i = backticks(i + 1);
      cur = word;
      cur.text += "$()";
    } else if (c === "#" && !cur && (i === 0 || /[\s;&|()]/.test(source[i - 1]))) {
      // a comment runs to the end of the line
      const eol = source.indexOf("\n", i);
      i = (eol === -1 ? source.length : eol) - 1;
    } else if (c === "<" && next === "<" && source[i + 2] === "<") {
      endWord();
      hereStringNext = true; // the next word is the command's input
      i += 2;
    } else if (c === "<" && next === "<") {
      endWord();
      const m = source.slice(i + 2).match(/^-?\s*(["']?)([\w.-]+)\1/);
      if (m) {
        pendingHeredocs.push({ tag: m[2], strip: source[i + 2] === "-", owner: current });
        i += 1 + m[0].length;
      } else i += 1;
    } else if (c === ">" || c === "<") {
      // a redirect: an fd number or & just before it is part of the operator
      if (cur && /^(\d+|&)$/.test(cur.text) && !cur.quoted) cur = null;
      else endWord();
      if (c === ">" && (next === ">" || next === "|")) i += 1; // >> appends; >| overwrites
      if (source[i + 1] === "&") {
        i += 1;
        // >&2, 2>&1 and >&- copy or close a stream and name no file; `>& file`
        // sends both streams to that file, the same as `&> file`.
        const dup = source.slice(i + 1).match(/^\s*(\d+|-)(?=$|[\s;&|()<>])/);
        if (dup) i += dup[0].length;
        else redirectNext = true;
      } else if (source[i + 1] === "(") {
        i = substitution(i + 2); // process substitution: <( ... ) and >( ... )
      } else redirectNext = true;
    } else if (c === "\n") {
      endCommand(false);
      // heredoc bodies start on the line after the one that opened them, and
      // belong to the command that opened them
      for (const h of pendingHeredocs) {
        const lines = [];
        let j = i + 1;
        while (j <= source.length) {
          const eol = source.indexOf("\n", j);
          const line = source.slice(j, eol === -1 ? source.length : eol);
          j = eol === -1 ? source.length + 1 : eol + 1;
          if ((h.strip ? line.replace(/^\t+/, "") : line) === h.tag) break;
          lines.push(line);
        }
        h.owner.stdin += lines.join("\n") + "\n";
        i = Math.min(j, source.length) - 1;
      }
      pendingHeredocs = [];
    } else if (c === ")" && untilParen) {
      endCommand(false);
      return { commands, end: i };
    } else if (c === ";" || c === "|" || c === "&" || c === "(" || c === ")") {
      if (c === "&" && next === ">") { startWord().text += "&"; continue; } // &> is a redirect
      const pipe = c === "|" && next !== "|";
      const feeding = pipeNext;
      endCommand(pipe);
      if (c === "(" && !pipe) pipeNext = feeding; // `echo x | (bash)` still reads the pipe
      if ((c === "&" && next === "&") || (c === "|" && (next === "|" || next === "&"))) i += 1;
    } else if (/\s/.test(c)) {
      endWord();
    } else {
      startWord().text += c;
    }
  }
  endCommand(false);
  return { commands, end: source.length };
}

// ---- reading one command -------------------------------------------------------

// A command's name without its folder: /usr/bin/git -> git.
const nameOf = (w) => (w?.text ?? "").replace(/^.*\//, "");
const SHELLS = new Set(["sh", "bash", "zsh", "dash"]);
// bash's long options, which it also accepts with one dash before any short
// option: `bash -login` is --login, not -l -o -g -i -n. Used only where it adds
// a preview-first ask (so -login is not taken for -n); the option reader above
// keeps reading such words as letters, because after a short option bash does.
const SHELL_LONG = /^--?(login|noprofile|norc|posix|verbose|version|help|debugger|dump-strings|dump-po-strings|restricted|noediting|pretty-print|rcfile|init-file)$/;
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
    else if (["sudo", "command", "builtin", "exec", "time", "nohup", "env", "npx", "nice", "stdbuf"].includes(n)) {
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
  if (/^--exclude(-dir|-from)?=/.test(t)) return false; // names what to leave out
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

// How a shell reads its arguments: whether it was given -c (then `end` is the
// index of the command text), and whether it runs its standard input as a
// script. It does unless given -c or a script file. With -s, the words after
// the options are the script's arguments: `bash -s -- -c x <<EOF` runs the
// heredoc, and `-c` there is only $1. Each o or O in an option group takes
// the next word as its value, wherever it sits: `bash -euo pipefail`,
// `bash -oe pipefail -c '...'`.
function shellArgs(args) {
  let i = 0;
  let c = false;
  let s = false;
  while (i < args.length) {
    const t = args[i].text;
    if (t === "--" || t === "-") { i += 1; break; }
    if (/^--(rcfile|init-file)$/.test(t)) { i += 2; continue; }
    if (/^--[\w-]+$/.test(t)) { i += 1; continue; }
    const m = t.match(/^([-+])([a-zA-Z]+)$/);
    if (!m) break;
    if (m[1] === "-" && m[2].includes("c")) c = true;
    if (m[1] === "-" && m[2].includes("s")) s = true;
    i += 1 + (m[2].match(/[oO]/g)?.length ?? 0);
  }
  const first = args[i]?.text;
  const fromStdin = !c && (s || first === undefined || /^\/(dev\/stdin|dev\/fd\/0|proc\/self\/fd\/0)$/.test(first));
  return { c, end: i, fromStdin };
}

// The text a command reads from a pipe. `seen` is true only when that text is
// written on this line in a form read here for certain: what echo or printf
// prints, or the heredoc or here-string fed to cat. A file cat names, another
// program's output, and printf formats or escapes other than \n are unseen;
// `texts` then holds the best reading there is.
function pipedText(command) {
  const from = command.pipedFrom;
  if (!from) return { texts: [], seen: true };
  const fed = unwrap(from.words);
  const n = nameOf(fed[0]);
  let args = fed.slice(1);
  if (n === "cat") {
    const seen = Boolean(from.stdin) && args.every((a) => a.text.startsWith("-"));
    return { texts: [args.map((a) => a.text).join(" ") + "\n" + from.stdin], seen };
  }
  if (n !== "echo" && n !== "printf") return { texts: [], seen: false };
  // echo's options count quoted or not; printf's `--` ends its options
  while (n === "echo" && args.length && /^-[neE]+$/.test(args[0].text)) args = args.slice(1);
  if (n === "printf" && args[0]?.text === "--") args = args.slice(1);
  const raw = args.map((a) => a.text).join(" ");
  const lines = raw.replace(/\\n/g, "\n");
  // Both readings are judged: bash's echo prints \n as it is, printf and
  // other shells' echo turn it into a line break.
  const texts = lines === raw ? [raw] : [raw, lines];
  return { texts, seen: !/\\[^n]/.test(raw) && !(n === "printf" && raw.includes("%")) };
}

const UNSEEN = "A shell is being fed commands this guard cannot read: from a file, another program, or printf formats and escapes. Write the commands out directly, or run a script file by name.";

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
    const sh = shellArgs(args);
    if (sh.c && args[sh.end]) split(args[sh.end].text).forEach(judge);
    // And, whatever the option parse says, the word after anything shaped like
    // -c is judged as a command line: bash accepts spellings such as -posix
    // and -login that a parser can misread. Reading too much is safe.
    args.forEach((a, k) => { if (/^-[a-zA-Z]*c[a-zA-Z]*$/.test(a.text) && args[k + 1]) split(args[k + 1].text).forEach(judge); });
    if (sh.fromStdin) {
      if (command.stdin) split(command.stdin).forEach(judge);
      if (command.pipedFrom) {
        const piped = pipedText(command);
        if (!piped.seen) deny(UNSEEN);
        piped.texts.forEach((t) => split(t).forEach(judge));
      }
    }
  }
  if (name === "eval") split(texts.join(" ")).forEach(judge);

  if (name === "git") {
    let i = 0;
    while (i < args.length && args[i].text.startsWith("-")) i += /^(-C|-c|--git-dir|--work-tree|--namespace)$/.test(args[i].text) ? 2 : 1;
    const verb = args[i]?.text;
    const rest = args.slice(i + 1);
    const restFlags = rest.filter((a) => !a.quoted && a.text.startsWith("-")).map((a) => a.text);
    if (verb === "commit") {
      // -n is the short form of --no-verify; -uno is -u with a value
      if (restFlags.some((f) => f === "--no-verify" || (/^-[a-zA-Z]*n[a-zA-Z]*$/.test(f) && !/^-u/.test(f)))) deny("Checks are not skipped. Fix what the check reports.");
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
    // Verbs that read or stage a file's contents. `git rm --cached .env.local`
    // and `git check-ignore .env.local` are how a careful session fixes a mistake.
    if (["add", "diff", "show", "stash", "blame", "cat-file", "mv", "checkout", "restore"].includes(verb) && rest.some(isEnvFile)) deny(NO_ENV);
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
  if (w.some((x) => ["psql", "pg_restore", "pgcli", "neonctl", "neon"].includes(nameOf(x)))) {
    const piped = pipedText(command).texts.join("\n");
    if (args.some((a) => destroysRows(a.text)) || destroysRows(command.stdin) || destroysRows(piped)) deny(NO_SQL);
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
    // xargs's own options, then the command it runs. -I, -a, -d, -E, -L, -n,
    // -P and -s take a value, attached or as the next word, also at the end of
    // a group such as -0I. -i, -e and -l take one only attached; -i and
    // --replace with none mean {}.
    let i = 0;
    let placeholder = "";
    while (i < args.length && args[i].text.startsWith("-") && args[i].text !== "-") {
      const f = args[i].text;
      i += 1;
      if (f === "--") break;
      if (f.startsWith("--")) {
        const eq = f.indexOf("=");
        const opt = eq === -1 ? f : f.slice(0, eq);
        if (opt === "--replace") placeholder = eq === -1 ? "{}" : f.slice(eq + 1);
        else if (eq === -1 && /^--(arg-file|delimiter|max-args|max-procs|max-chars|process-slot-var)$/.test(opt)) i += 1;
        continue;
      }
      for (let k = 1; k < f.length; k += 1) {
        const rest = f.slice(k + 1);
        if ("ILnPsEda".includes(f[k])) {
          const value = rest || (args[i++]?.text ?? "");
          if (f[k] === "I") placeholder = value;
          break;
        }
        if ("iel".includes(f[k])) {
          if (f[k] === "i") placeholder = rest || "{}";
          break;
        }
      }
    }
    const inner = args.slice(i);
    if (nameOf(inner[0]) === "rm" && recursive(inner.slice(1))) {
      const named = targetsOf(inner.slice(1));
      // Safe only when every target is a named place with the piped name inside it.
      // Items written anywhere on this pipe are read too, through cat or tee:
      // `echo ../.. | xargs -i rm -rf .next/{}` climbs out. Over-reading only refuses more.
      let climbs = false;
      for (let src = command; src; src = src.pipedFrom) {
        if (src.stdin.includes("..") || (src !== command && src.words.some((x) => x.text.includes("..")))) climbs = true;
      }
      const anchored = !climbs && placeholder && named.length && named.every((t) => t.includes(placeholder) && !wipes(t.split(placeholder).join("x")) && !wipes(t.split(placeholder)[0] || "."));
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
    else if (SHELLS.has(name) && !flags.some((f) => !SHELL_LONG.test(f) && /^-[a-zA-Z]*n[a-zA-Z]*$/.test(f))) {
      // a script file named as an argument; text given to -c was judged above
      const at = flags.some((f) => !SHELL_LONG.test(f) && /^-[a-zA-Z]*c[a-zA-Z]*$/.test(f)) ? -1 : args.findIndex((a) => !/\s/.test(a.text) && nameOf(a) === "ship.sh");
      if (at !== -1) scriptArgs = texts.slice(at + 1);
    } else if (["npm", "pnpm", "yarn", "bun"].includes(name)) {
      // The script is the first plain word after "run". For npm, only what
      // follows a bare -- reaches the script: `npm run ship --check-only`
      // gives the flag to npm, and the script ships.
      const run = texts.findIndex((t) => t === "run" || t === "run-script");
      const start = run !== -1 ? run + 1 : name === "npm" ? -1 : 0;
      const at = start === -1 ? -1 : texts.findIndex((t, j) => j >= start && !t.startsWith("-"));
      if (at !== -1 && texts[at] === "ship") {
        const after = texts.slice(at + 1);
        const dd = after.indexOf("--");
        scriptArgs = name === "npm" ? (dd === -1 ? [] : after.slice(dd + 1)) : after.filter((t) => t !== "--");
      }
    } else if (name === "node") {
      const run = texts.indexOf("--run");
      if (run !== -1 && texts[run + 1] === "ship") scriptArgs = texts.slice(run + 2).filter((t, j) => !(j === 0 && t === "--"));
    }
    if (scriptArgs && !(scriptArgs.length === 1 && scriptArgs[0] === "--check-only")) wouldShip = true;
  }
}

// A command too strange to read is refused, never waved through.
try {
  split(cmd).forEach(judge);
} catch {
  deny("guard-bash could not make sense of this command, so it refused it. Write it more simply.");
}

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
