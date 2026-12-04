#!/usr/bin/env node
// Holds the words Claude writes to American spelling: the app's code and copy
// (app/, components/, lib/), the project's docs, the instructions in .claude/,
// and the Markdown files at the root. It flags common British forms (colour,
// organise, centre, labelled, ...), from a list, not a dictionary.
// Code in Markdown backticks or fences keeps its own form and is skipped. So is
// any line that carries the marker spelling-ok: use it for a proper name, a
// quotation, or another library's spelling, never to silence a real slip.
// Why: the writing-style skill asks for American English, and advice can be
// forgotten; a check cannot.
import { readdirSync, readFileSync, lstatSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const DIRS = ["app", "components", "lib", "docs", ".claude"];
const ROOT_FILES = ["README.md", "CLAUDE.md", "REVIEW.md"];
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", ".screens"]);
const MARKER = "spelling-ok";

const BRITISH = new RegExp(
  "\\b(?:" +
    [
      // -our
      "(?:colo|behavio|favo|hono|labo|neighbo|flavo|humo|rumo|harbo|endeavo|savo|armo|odo)ur\\w*",
      // -ise (stems listed one by one: "rise", "wise", "premise" and the like are fine)
      "(?:organi|reali|recogni|prioriti|optimi|customi|apologi|authori|categori|summari|minimi|maximi|utili|standardi|finali|initiali|normali|personali|visuali|memori|emphasi|critici|saniti|speciali|characteri|synchroni|seriali|locali|capitali|stabili|moderni|moneti|digiti|centrali|generali|harmoni|itemi|mobili|neutrali|penali|publici|randomi|sympathi|tokeni|vapori)s(?:e|es|ed|ing|ation|ations|er|ers)",
      "analys(?:e|ed|ing)",
      "paralys(?:e|ed|ing)",
      // -re
      "(?:cent|theat|met|kilomet|centimet|millimet|lit|fib|calib|sab|mit)re[sd]?",
      // -ce nouns
      "(?:licen|defen|offen|preten)ces?",
      // doubled l
      "(?:label|cancel|model|travel|level|signal|fuel|total|counsel|marshal)l(?:ed|ing|er|ers)",
      "jewellery",
      // the rest
      "catalogue[sd]?",
      "programmes?",
      "grey(?:s|ed|er|ish|ness)?",
      "cheques?",
      "judgements?",
      "acknowledgements?",
      "enrolments?",
      "fulfil(?:s|ment)?",
      "enrols?",
      "skilful(?:ly)?",
      "wilful(?:ly)?",
      "instalments?",
      "focuss(?:ed|ing|es)",
      "aluminium",
      "whilst",
      "amongst",
      "learnt",
      "spelt",
      "tyres?",
      "ploughs?",
      "moulds?",
      "sceptic(?:al|ism)?",
      "manoeuvres?",
      "aeroplanes?",
      "artefacts?",
      "pyjamas",
    ].join("|") +
    ")\\b",
  "gi",
);

// Symlinks are not followed: a link can loop, dangle, or lead out of the repo.
function* walk(dir) {
  let names;
  try {
    names = readdirSync(dir);
  } catch (e) {
    console.error(`spelling: cannot read ${relative(root, dir)} (${e.code}). Fix its permissions, or move it out of the scanned folders.`);
    process.exit(1);
  }
  for (const name of names) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    const st = lstatSync(p);
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) yield* walk(p);
    else if (/\.(md|mdx|tsx?|jsx?|mjs)$/.test(name) && !/\.test\.[cm]?[tj]sx?$/.test(name)) yield p;
  }
}

function files() {
  const out = [];
  for (const d of DIRS) if (existsSync(join(root, d))) out.push(...walk(join(root, d)));
  for (const f of ROOT_FILES) if (existsSync(join(root, f))) out.push(join(root, f));
  return out;
}

// The lines of a Markdown file that sit inside a code fence. A fence closes
// only on the same character, at least as long as the one that opened it, so
// a ``` line inside a ```` block does not end it. A fence never closed hides
// nothing: its lines count as prose.
function fencedLines(lines) {
  const fenced = new Set();
  let open = null;
  let body = [];
  lines.forEach((line, i) => {
    const m = /^\s*(`{3,}|~{3,})/.exec(line);
    if (!open) {
      if (m) {
        open = m[1];
        body = [i];
      }
    } else if (m && m[1][0] === open[0] && m[1].length >= open.length && line.trim() === m[1]) {
      for (const j of [...body, i]) fenced.add(j);
      open = null;
    } else body.push(i);
  });
  return fenced;
}

// The marker counts only as a word of its own, outside code spans.
const MARKER_RE = new RegExp(`(^|[^\\w-])${MARKER}(?![\\w-])`);
// A code span is a run of backticks closed by a run of the same length.
const CODE_SPAN = /(`+)[^`][\s\S]*?\1(?!`)/g;

const findings = [];
for (const file of files()) {
  const rel = relative(root, file);
  const markdown = /\.mdx?$/.test(file);
  let source;
  try {
    source = readFileSync(file, "utf8");
  } catch (e) {
    console.error(`spelling: cannot read ${rel} (${e.code}). Fix its permissions, or move it out of the scanned folders.`);
    process.exit(1);
  }
  const lines = source.split("\n");
  const fenced = markdown ? fencedLines(lines) : new Set();
  lines.forEach((line, i) => {
    if (fenced.has(i)) return;
    const text = markdown ? line.replace(CODE_SPAN, " ") : line;
    if (MARKER_RE.test(text)) return;
    for (const m of text.matchAll(BRITISH)) findings.push(`${rel}:${i + 1}  ${m[0]}`);
  });
}

if (findings.length) {
  console.error("British spellings found. Use the American form (skill writing-style, grammar.md):");
  for (const f of findings) console.error("  " + f);
  console.error(`A proper name, a quotation, or another library's spelling can stay: put ${MARKER} on that line.`);
  process.exit(1);
}
console.log("spelling: ok");
