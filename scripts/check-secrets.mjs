#!/usr/bin/env node
// Refuses a commit-able tree that holds something shaped like a secret.
// Reads the files git tracks or would track; .env files are ignored by git and
// must stay that way.
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";

const PATTERNS = [
  [/postgres(?:ql)?:\/\/[^\s:@/]+:[^\s@/]+@(?!localhost|127\.0\.0\.1|example)[^\s"'`]+/i, "database connection string"],
  [/\bsk-ant-[A-Za-z0-9_-]{20,}/, "Anthropic API key"],
  [/\bsk-[A-Za-z0-9]{32,}/, "API key"],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, "GitHub token"],
  [/\bAKIA[0-9A-Z]{16}\b/, "AWS access key"],
  [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, "private key"],
  [/\bnapi_[A-Za-z0-9]{40,}/, "Neon API key"],
];

let files = [];
try {
  files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean);
} catch {
  console.log("secrets: skipped (not a git repository)");
  process.exit(0);
}

const findings = [];
for (const f of files) {
  if (/^\.env(\..*)?$/.test(f) && f !== ".env.example") findings.push(`${f}  an env file is tracked by git`);
  if (!existsSync(f) || /\.(png|jpg|jpeg|gif|ico|webp|woff2?|lock)$/.test(f) || f === "package-lock.json") continue;
  if (f === "scripts/check-secrets.mjs") continue;
  let src;
  try { src = readFileSync(f, "utf8"); } catch { continue; }
  src.split("\n").forEach((line, i) => {
    for (const [re, what] of PATTERNS) if (re.test(line)) findings.push(`${f}:${i + 1}  ${what}`);
  });
}

if (findings.length) {
  console.error("Possible secrets in the repo. Secrets live in Vercel's environment variables, never in a file:");
  for (const x of findings) console.error("  " + x);
  process.exit(1);
}
console.log("secrets: ok");
