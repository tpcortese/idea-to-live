#!/usr/bin/env node
// Applies db/migrations/*.sql in name order, once each, inside a transaction.
// Runs before `next build`, so the live database is migrated by the same
// deploy that ships the code needing it.
//
// It does nothing when there is no DATABASE_URL, and nothing on a Vercel
// preview build: a preview must never change the production database.
// (Set MIGRATE_PREVIEW=1 only once previews have their own database branch.)
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const dir = join(process.cwd(), "db", "migrations");
const statusOnly = process.argv.includes("--status");

if (!url) {
  console.log("migrate: no DATABASE_URL, nothing to do");
  process.exit(0);
}
if (process.env.VERCEL && process.env.VERCEL_ENV !== "production" && !process.env.MIGRATE_PREVIEW) {
  console.log(`migrate: skipped on a ${process.env.VERCEL_ENV} build`);
  process.exit(0);
}
if (!existsSync(dir)) {
  console.log("migrate: no db/migrations folder, nothing to do");
  process.exit(0);
}

const files = readdirSync(dir).filter((f) => /^\d{4}-[a-z0-9-]+\.sql$/.test(f)).sort();
const stray = readdirSync(dir).filter((f) => f.endsWith(".sql") && !files.includes(f));
if (stray.length) {
  console.error(`migrate: these files are not named NNNN-short-name.sql: ${stray.join(", ")}`);
  process.exit(1);
}

const { default: pg } = await import("pg");
const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const client = new pg.Client({ connectionString: url, ssl: isLocal ? false : undefined });
await client.connect();
try {
  // One migrator at a time, even if two builds overlap.
  await client.query("select pg_advisory_lock(7214001)");
  await client.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((r) => r.name));
  const pending = files.filter((f) => !done.has(f));
  if (statusOnly) {
    console.log(`migrate: ${done.size} applied, ${pending.length} pending${pending.length ? ": " + pending.join(", ") : ""}`);
  } else {
    for (const f of pending) {
      const sql = readFileSync(join(dir, f), "utf8");
      await client.query("begin");
      try {
        await client.query(sql);
        await client.query("insert into schema_migrations (name) values ($1)", [f]);
        await client.query("commit");
        console.log(`migrate: applied ${f}`);
      } catch (err) {
        await client.query("rollback");
        console.error(`migrate: ${f} failed and was rolled back: ${err.message}`);
        process.exitCode = 1;
        break;
      }
    }
    if (!pending.length) console.log("migrate: up to date");
  }
} finally {
  await client.end();
}
