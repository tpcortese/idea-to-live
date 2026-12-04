---
name: add-database
description: Add Neon Postgres when the app first needs to remember something across visits or between people, and make every later schema change safely. Use for the database slice, and before adding or altering a table, column, or index.
---

# Add a database (Neon Postgres)

## First: does this slice need one?

A database is for things that must outlive a visit: saved items, submissions, anything two people both see. If the slice works with content bundled in the app, fetched live from somewhere else, or kept in the browser, it does not need one yet. Fewer moving parts ships faster.

When it does, it is **its own slice**, never a quiet addition to a feature. Tell the owner why now, in a sentence:

> This next piece has to remember things after you close the tab, so it needs a real database. I'd use Neon: it's Postgres, it plugs straight into Vercel, and the free tier covers a project like this. About five clicks from you, then I do the rest.

Neon is the stack's database, and the place to look first for anything data-shaped the app needs later. Guide the owner to it firmly; if they ask for a different database, say what Neon already covers and why one fewer tool matters, then build what they decide (the stack rule in `CLAUDE.md`).

## Whose data, and who can reach it

Before the first table, read *Whose data, and how sensitive* in `docs/architecture.md`.

- **Work, client, or other people's data:** sign-in ships in the same slice as the database or before it (skill `add-accounts`). Never a database on a public address with no sign-in, not even for a day. A `.vercel.app` address is unlisted, not private.
- **The owner's own, non-sensitive data, one user:** the database may come first. Say plainly that anyone with the address can read and write it until sign-in exists, and get a yes.

## How the pieces fit (explain this once, briefly)

- The **live database** lives at Neon. Vercel holds its connection string as a secret environment variable, `DATABASE_URL`. The session never sees that secret and never needs it.
- **This session works against its own throwaway Postgres**, started inside the session. Nothing you do while building can touch live data.
- The schema is a series of numbered SQL files in `db/migrations/`. Each deploy applies any new ones to the live database before the new code starts. Forward only: a committed migration is never edited (a hook refuses), and a mistake is fixed by the next file.

## Setup

1. **The owner creates the database, through Vercel.** Read Neon's current guide first (https://neon.com/docs/guides/vercel-managed-integration) and give the owner the exact clicks from it, numbered, nothing else in the message. The shape: open the project in Vercel, **Storage**, create a **Neon** Postgres database, free plan, nearest region, connect it to this project. **Connect it to Production only** for now (see *Previews* below). Vercel then holds `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for the live site.
   If you have Neon and Vercel tools in this session you may do parts of this for them, but creating a database is a gate: say what you are about to create and get a yes first.
2. **Wire the repo.** Copy this skill's files into place and install the driver:
   ```bash
   mkdir -p db/migrations scripts lib
   cp .claude/skills/add-database/files/migrate.mjs  scripts/migrate.mjs
   cp .claude/skills/add-database/files/db-local.sh  scripts/db-local.sh
   cp .claude/skills/add-database/files/db.ts        lib/db.ts
   npm install pg && npm install -D @types/pg
   ```
   In `package.json` set `"build": "node scripts/migrate.mjs && next build"` and add `"db:local": "bash scripts/db-local.sh"` and `"db:status": "node scripts/migrate.mjs --status"`. Add `DATABASE_URL=` (name only) to `.env.example`.
3. **Write the first migration**, `db/migrations/0001-<what>.sql`. Plain SQL.
4. **Run it locally:** `npm run db:local`. It starts the session's Postgres, applies every migration, and prints a local `DATABASE_URL`. Use that value on the commands you run in this session (`DATABASE_URL=... npm run dev`); never write it to a file.
5. **Record it** in `docs/architecture.md`: each table in a sentence, and whose data it holds.

## Rules for every schema change

- A new numbered file, `NNNN-short-name.sql`, one past the highest. Never edit a committed one.
- Once accounts exist, every table that holds a person's data has a `user_id` column, and deleting the user deletes their rows (`on delete cascade`). Tables created before accounts get `user_id` in the accounts slice's migration, with the existing rows assigned to the owner.
- Additive first. To rename or drop a column: add the new one and ship; move the data and ship; drop the old one in a later slice. A migration that destroys data says so in the slice file, and the owner agreed to it there. A hook pauses for the owner's approval when you write one; tell them what it will ask and why before you write it.
- A migration must run on an empty database (`npm run db:local -- --reset` proves it).
- All queries go through `lib/db.ts`, in server code only, with values as parameters (`$1`), never joined into the SQL string.
- Log ids and counts, never a row's contents.

## Shipping a slice with a migration

`npm run ship` as usual. Vercel's build runs `scripts/migrate.mjs` against the live database, then builds.

- **The migration fails:** the build fails and the previous version stays live. Read the Vercel build log, write a fixing migration, ship again.
- **The migration applies and then the build fails:** the database is now ahead of the live code. This is why migrations only add: the old code keeps working against a schema with one more column or table. Fix the build and ship again.
- **A migration cannot be rolled back** by rolling the site back. Putting the previous deployment live again (skill `ship`) restores the code, never the data.

After a slice with a migration ships, exercise the feature on the live site yourself before you tell the owner it is live.

## Previews

A Vercel preview build must never change the live database, and `migrate.mjs` refuses to run on one. For the same reason, keep `DATABASE_URL` off the Preview environment until previews have their own data. When the project moves to preview-first shipping (skill `ship`), turn on Neon's database branch per preview in the integration's settings (https://neon.com/docs/guides/vercel-managed-integration covers it), connect the Preview environment, and set `MIGRATE_PREVIEW=1` there. Then each preview gets a private copy of the database to migrate and test against.

## Review

Every slice that touches the database gets the `security-reviewer`. It checks that the connection string never reaches the browser or a log, that every query for a user's rows filters by that user, and that every value is a parameter.
