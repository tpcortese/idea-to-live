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
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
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
      "(?:organi|reali|recogni|prioriti|optimi|customi|apologi|authori|categori|summari|minimi|maximi|utili|standardi|finali|initiali|normali|personali|visuali|memori|emphasi|critici|saniti)s(?:e|es|ed|ing|ation|ations|er|ers)",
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

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(md|mdx|tsx?|jsx?|mjs)$/.test(name) && !/\.test\.[cm]?[tj]sx?$/.test(name)) yield p;
  }
}

function files() {
  const out = [];
  for (const d of DIRS) if (existsSync(join(root, d))) out.push(...walk(join(root, d)));
  for (const f of ROOT_FILES) if (existsSync(join(root, f))) out.push(join(root, f));
  return out;
}

const findings = [];
for (const file of files()) {
  const rel = relative(root, file);
  const markdown = /\.mdx?$/.test(file);
  const lines = readFileSync(file, "utf8").split("\n");
  // Code fences pair up. A fence never closed hides nothing: it is ignored.
  const fences = markdown ? lines.flatMap((l, i) => (/^\s*(```|~~~)/.test(l) ? [i] : [])) : [];
  if (fences.length % 2) fences.pop();
  const inFence = (i) => fences.some((f, k) => k % 2 === 0 && i >= f && i <= fences[k + 1]);
  lines.forEach((line, i) => {
    if (inFence(i) || line.includes(MARKER)) return;
    const text = markdown ? line.replace(/`[^`]*`/g, " ") : line;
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
