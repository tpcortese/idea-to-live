#!/usr/bin/env node
// Holds the UI to the design tokens: no raw color (hex, rgb(), oklch(), ...)
// and no Tailwind palette class (bg-zinc-50, text-black, ...) outside
// app/globals.css.
// Why: one source of color is what makes light and dark themes, and a later
// redesign, a change to one file. See .claude/skills/design-system.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const dirs = ["app", "components", "lib"].filter((d) => existsSync(join(root, d)));
const TOKEN_FILE = join("app", "globals.css");
const HEX = /#[0-9a-fA-F]{3,8}\b/g;
const FUNC = /\b(?:rgba?|hsla?|oklch|oklab)\(\s*[\d.]/g;
const PALETTE =
  /\b(?:bg|text|border|ring|fill|stroke|from|to|via|outline|decoration|divide|placeholder|caret|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white)(?:-\d{2,3})?\b/g;

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(tsx?|jsx?|css)$/.test(name) && !/\.test\.[tj]sx?$/.test(name)) yield p;
  }
}

const findings = [];
for (const d of dirs) {
  for (const file of walk(join(root, d))) {
    const rel = relative(root, file);
    if (rel === TOKEN_FILE) continue;
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      for (const re of [HEX, FUNC, PALETTE]) {
        for (const m of line.matchAll(re)) findings.push(`${rel}:${i + 1}  ${m[0]}`);
      }
    });
  }
}

if (findings.length) {
  console.error("Raw colors found. Use a token from app/globals.css (bg-surface, text-fg-muted, ...):");
  for (const f of findings) console.error("  " + f);
  process.exit(1);
}
console.log("tokens: ok");
