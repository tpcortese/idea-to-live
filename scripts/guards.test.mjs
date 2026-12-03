// Tests for the repo's own guards. A guard that has never failed has never
// been tested: each case below is a way one of them once did, or could, let
// something through.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function project(files) {
  const dir = mkdtempSync(join(tmpdir(), "guards-"));
  for (const [name, body] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), body);
  }
  return dir;
}
function runScript(script, files) {
  const dir = project(files);
  const r = spawnSync("node", [join(repo, "scripts", script)], { cwd: dir, encoding: "utf8" });
  rmSync(dir, { recursive: true, force: true });
  return r;
}
function hook(name, toolInput, files = {}) {
  const dir = project(files);
  const r = spawnSync("node", [join(repo, ".claude", "hooks", name)], {
    cwd: dir,
    encoding: "utf8",
    input: typeof toolInput === "string" ? toolInput : JSON.stringify({ tool_input: toolInput }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
  });
  rmSync(dir, { recursive: true, force: true });
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput.permissionDecision : "allow";
}

// ---- check-routes ----------------------------------------------------------

const routes = (files) => runScript("check-routes.mjs", files).status;

test("routes: a route built with withUser passes", () => {
  assert.equal(routes({ "app/api/notes/route.ts": "export const GET = withUser(async (req, user) => Response.json([]));\n" }), 0);
});
test("routes: a route declared public passes", () => {
  assert.equal(routes({ "app/api/health/route.ts": "// public: uptime only\nexport async function GET() { return Response.json({}); }\n" }), 0);
});
test("routes: a route that says nothing fails", () => {
  assert.equal(routes({ "app/api/x/route.ts": "export async function GET() { return Response.json({}); }\n" }), 1);
});
test("routes: calling the check and ignoring the result fails", () => {
  assert.equal(
    routes({ "app/api/x/route.ts": "export async function GET() { await withUser(); return Response.json(await all()); }\n" }),
    1,
  );
});
test("routes: withUser named only in a comment fails", () => {
  assert.equal(routes({ "app/api/x/route.ts": "// withUser( goes here later\nexport const DELETE = async () => new Response();\n" }), 1);
});
test("routes: one guarded method does not cover an unguarded one", () => {
  assert.equal(
    routes({ "app/api/x/route.ts": "export const GET = withUser(async () => new Response());\nexport async function DELETE() { return new Response(); }\n" }),
    1,
  );
});
test("routes: a server action fails, wherever it lives", () => {
  assert.equal(routes({ "app/notes/actions.ts": '"use server";\nexport async function deleteNote(id: string) {}\n' }), 1);
  assert.equal(routes({ "lib/actions.ts": "'use server'\nexport async function x() {}\n" }), 1);
});
test("routes: the auth provider's own handler is exempt", () => {
  assert.equal(routes({ "app/api/auth/[...path]/route.ts": "export const GET = pass('GET');\n" }), 0);
});

// ---- check-tokens ----------------------------------------------------------

const tokens = (body) => runScript("check-tokens.mjs", { "app/page.tsx": body }).status;

test("tokens: semantic classes pass", () => {
  assert.equal(tokens('export default () => <p className="bg-surface text-fg-muted border-border" />;\n'), 0);
});
for (const bad of ["#fff", "#1d4ed8", "bg-zinc-50", "text-black", "rgb(0 0 0)", "rgba(0,0,0,.5)", "hsl(210 50% 40%)", "oklch(0.7 0.1 200)"]) {
  test(`tokens: ${bad} fails`, () => {
    assert.equal(tokens(`export const c = "${bad}";\n`), 1);
  });
}
test("tokens: the token file itself may hold raw colors", () => {
  assert.equal(runScript("check-tokens.mjs", { "app/globals.css": ":root { --bg: #fafaf9; }\n" }).status, 0);
});

// ---- hooks -----------------------------------------------------------------

test("protect-paths: env files are refused, the example is not", () => {
  assert.equal(hook("protect-paths.mjs", { file_path: ".env.local", content: "X=1" }), "deny");
  assert.equal(hook("protect-paths.mjs", { file_path: ".env", content: "X=1" }), "deny");
  assert.equal(hook("protect-paths.mjs", { file_path: ".env.example", content: "X=" }), "allow");
  assert.equal(hook("protect-paths.mjs", { file_path: "app/page.tsx", content: "x" }), "allow");
});
test("protect-paths: unreadable input is refused", () => {
  assert.equal(hook("protect-paths.mjs", "not json"), "deny");
});
test("protect-paths: a new migration that only adds is allowed", () => {
  assert.equal(
    hook("protect-paths.mjs", { file_path: "db/migrations/0002-tags.sql", content: "create table tags (id serial primary key);\nalter table notes add column tag_id int;" }),
    "allow",
  );
});
for (const sql of [
  "drop table notes;",
  "ALTER TABLE notes DROP COLUMN body;",
  "truncate notes;",
  "delete from notes where created_at < now();",
  "alter table notes alter column body type varchar(10);",
]) {
  test(`protect-paths: asks before "${sql}"`, () => {
    assert.equal(hook("protect-paths.mjs", { file_path: "db/migrations/0003-x.sql", content: sql }), "ask");
    assert.equal(hook("protect-paths.mjs", { file_path: "db/migrations/0003-x.sql", new_string: sql }), "ask");
  });
}
test("protect-paths: a destructive word inside an SQL comment does not ask", () => {
  assert.equal(hook("protect-paths.mjs", { file_path: "db/migrations/0004-x.sql", content: "-- we will drop table old later\ncreate index i on notes (id);" }), "allow");
});

const bash = (command, files) => hook("guard-bash.mjs", { command }, files);

for (const cmd of [
  "git push --force origin x",
  "git push origin main",
  "git push origin HEAD:main",
  "git commit -m x --no-verify",
  "rm -rf /",
  "rm -rf ~",
  'psql -c "DROP TABLE users"',
  "cat .env.local",
  "cat ./.env.local",
  "source .env.local",
  "echo SECRET=1 > .env.local",
  "cp .env.production /tmp/x",
  "gh pr create --fill",
  "gh pr merge 3 --squash",
  "gh auth login",
]) {
  test(`guard-bash: refuses "${cmd}"`, () => assert.equal(bash(cmd), "deny"));
}
for (const cmd of [
  "git push -u origin claude/abc",
  "git push -u origin main-ideas",
  "git push origin feature/main.page",
  "rm -rf .next node_modules",
  "cat .env.example",
  "npm run check",
  "npm run ship",
  "git merge origin/main",
  "ls app/environment",
]) {
  test(`guard-bash: allows "${cmd}"`, () => assert.equal(bash(cmd), "allow"));
}
test("guard-bash: in preview-first mode, shipping asks; checking does not", () => {
  const files = { "docs/status.md": "# Status\n\nLive: https://x.vercel.app\nShipping mode: preview first\n" };
  assert.equal(bash("npm run ship", files), "ask");
  assert.equal(bash("npm run ship -- --check-only", files), "allow");
  assert.equal(bash("npm run ship", { "docs/status.md": "Shipping mode: straight to production\n" }), "allow");
});

// ---- ship: the live check --------------------------------------------------

test("ship: an unreachable site exits 3 quickly, never loops to a false failure", () => {
  const dir = project({ "docs/status.md": "# Status\n\nLive: http://127.0.0.1:9\n" });
  const git = (...a) => execFileSync("git", a, { cwd: dir, stdio: "ignore" });
  git("init", "-q", "-b", "main");
  git("-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "--allow-empty", "-m", "x");
  git("init", "-q", "--bare", "remote.git");
  git("remote", "add", "origin", join(dir, "remote.git"));
  git("push", "-q", "origin", "main");
  const r = spawnSync("bash", [join(repo, "scripts", "ship.sh"), "--check-only"], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, SHIP_POLL_SECONDS: "0" },
  });
  rmSync(dir, { recursive: true, force: true });
  assert.equal(r.status, 3, r.stderr);
  assert.match(r.stderr, /cannot reach/);
});
