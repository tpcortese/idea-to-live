---
name: add-accounts
description: Add sign-in with Neon Auth when the app first needs to know who someone is, and write any route or query that reads or changes a person's data. Use for the accounts slice, and before adding an API route, a page that shows someone's data, or a query keyed by user.
---

# Add accounts (Neon Auth)

## First: does this slice need sign-in?

Sign-in is for when the app must tell people apart: private data, saved work per person, anything only some people may see. A tool only the owner uses can stay behind an unlisted address for a slice or two, but not once it holds anything sensitive. When sign-in is needed it is **its own slice**, after the database (Neon Auth keeps its users in the same Neon project).

Tell the owner in a sentence why now, and ask the one product question that shapes it: **who is allowed to sign up?** Anyone, only people they invite, or only addresses at their company's domain. Open sign-up is rarely what an internal tool wants.

## Two different questions

Explain this once; it is the idea the whole skill rests on.

- **Who are you?** Sign-in answers this. Neon Auth handles passwords, sessions and cookies so this repo does not.
- **What may you see?** Sign-in does not answer this. Knowing someone is signed in says nothing about whose data they may read. Every query answers it, by filtering on the signed-in person's own id.

Most real leaks in small apps are the second question left unanswered.

## Setup

Neon Auth's package and setup change between versions. **Read the current quickstart before writing code** (https://neon.com/docs/auth/quick-start/nextjs.md) and trust it over this file where they differ.

1. **Turn Auth on** for the Neon project. With Neon tools in this session, provision it (a gate: say what you are about to do, get a yes). Otherwise give the owner the clicks from the quickstart. Either way you end with an Auth URL.
2. **Secrets go to Vercel, not here.** The owner adds two environment variables to the Vercel project: `NEON_AUTH_BASE_URL` (the Auth URL) and `NEON_AUTH_COOKIE_SECRET` (32 or more random characters; have them generate it, never paste it in chat). Add both names to `.env.example`. Dictate the exact clicks, then have them redeploy.
3. **Add the live address as a trusted domain** in Neon Auth, or sign-in fails with "Invalid origin".
4. **Wire the repo:**
   ```bash
   npm install @neon/auth@latest
   mkdir -p lib/auth "app/api/auth/[...path]"
   cp .claude/skills/add-accounts/files/server.ts        lib/auth/server.ts
   cp .claude/skills/add-accounts/files/require-user.ts  lib/auth/require-user.ts
   cp .claude/skills/add-accounts/files/auth-route.ts    "app/api/auth/[...path]/route.ts"
   cp .claude/skills/add-accounts/files/proxy.ts         proxy.ts
   ```
   Then build the sign-in and sign-up pages from the quickstart, using the kit and tokens (skill `design-system`) and the `ui-standards` list: labeled fields, a real error sentence for a wrong password, a way back.
5. **Build with placeholders in the session.** The session has no real Auth URL. For `npm run build` here: `NEON_AUTH_BASE_URL=https://example.invalid NEON_AUTH_COOKIE_SECRET=build-placeholder-secret-at-least-32-chars npm run build`. Real sign-in is tested on the live site.

## Rules for every route and query

- **Every API route starts with `requireUser()`**, or with a first line `// public: <reason>`. `npm run check` fails anything else.
  ```ts
  const user = await requireUser();
  if (user instanceof Response) return user;
  ```
- **Whose row is it.** Every query for a person's data filters by `user.id` from the session. Never by an id from the URL, the query string or the body alone: load the row, compare its `user_id` to `user.id`, and only then return or change it. Writes and deletes re-check, every call.
- **A role grants nothing by itself.** If some people may see others' data (a manager, a teammate), that is a relationship stored in the database and checked on the server in one function, never a flag the caller sends.
- **The proxy is a convenience.** `proxy.ts` sends signed-out visitors to the sign-in page for the paths it lists. It is never the lock; the route is.
- **Test the boundary.** For each new route, a test proves that a signed-out caller gets 401 and that user A cannot read user B's row. Write it by breaking the check once and watching the test go red.
- **Deleting an account deletes its data.** Tables cascade from the user (skill `add-database`).

## Review

The accounts slice, and every slice after it that adds a route or a query, gets the `security-reviewer`. This is also the natural moment to offer the owner preview-first shipping (skill `ship`): once other people can sign in, a broken deploy has an audience.
