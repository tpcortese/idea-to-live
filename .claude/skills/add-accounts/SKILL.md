---
name: add-accounts
description: Add sign-in with Neon Auth when the app first needs to know who someone is, and write any route or query that reads or changes a person's data. Use for the accounts slice, and before adding an API route, a page that shows someone's data, or a query keyed by user.
---

# Add accounts (Neon Auth)

## First: does this slice need sign-in?

Sign-in is for when the app must tell people apart, or must keep strangers out: private data, saved work per person, anything only some people may see. A tool that stores nothing sensitive and has one user can stay on an unlisted address for a slice or two. Anything that holds work, client, or other people's data gets sign-in in the same slice as its database, never after (skill `add-database`, *Whose data*). Neon Auth keeps its users in the same Neon project as the database, so the two are set up together.

Tell the owner in a sentence why now, and ask the one product question that shapes it: **who is allowed to sign up?** Anyone, only people they invite, or only addresses at their company's domain. Open sign-up is rarely what an internal tool wants.

## Two different questions

Explain this once; it is the idea the whole skill rests on.

- **Who are you?** Sign-in answers this. Neon Auth handles passwords, sessions, and cookies so this repo does not.
- **What may you see?** Sign-in does not answer this. Knowing someone is signed in says nothing about whose data they may read. Every query answers it, by filtering on the signed-in person's own id.

Most real leaks in small apps are the second question left unanswered.

## Setup

Neon Auth's package and setup change between versions. **Read the current quickstart before writing code** (https://neon.com/docs/auth/quick-start/nextjs.md) and trust it over this file where they differ.

1. **Turn Auth on** for the Neon project. With Neon tools in this session, provision it (a gate: say what you are about to do, get a yes). Otherwise give the owner the clicks from the quickstart. Either way you end with an Auth URL.
2. **Secrets go to Vercel, not here.** The owner adds two environment variables to the Vercel project: `NEON_AUTH_BASE_URL` (the Auth URL) and `NEON_AUTH_COOKIE_SECRET` (32 or more random characters). They have no terminal, so tell them how to make one: the password generator in their password manager, set to 40 or more characters, letters and digits. It is never pasted into the chat. Add both names to `.env.example`. Dictate the exact clicks, then have them redeploy.
3. **Add the live address as a trusted domain** in Neon Auth, or sign-in fails with "Invalid origin".
4. **Wire the repo:**
   ```bash
   npm install @neon/auth@latest
   mkdir -p lib/auth "app/api/auth/[...path]"
   cp .claude/skills/add-accounts/files/server.ts      lib/auth/server.ts
   cp .claude/skills/add-accounts/files/user.ts        lib/auth/user.ts
   cp .claude/skills/add-accounts/files/auth-route.ts  "app/api/auth/[...path]/route.ts"
   cp .claude/skills/add-accounts/files/proxy.ts       proxy.ts
   mkdir -p app/app && cp .claude/skills/add-accounts/files/private-loading.tsx app/app/loading.tsx
   ```
   Signed-in pages live under `app/app/` (the proxy guards that path). The `loading.tsx` there is required, not decoration: this app builds with cached components, and a page that reads the session fails `npm run build` unless a loading boundary sits above it.
   Then build the sign-in and sign-up pages from the quickstart, using the kit and tokens (skill `design-system`) and the `ui-standards` list: labeled fields, a real error sentence for a wrong password, a way back. The quickstart uses server actions for its forms; this repo does not allow them. Use the client SDK, or post the forms to your own routes. Only Neon's catch-all handler is exempt from the route check; any route you write, including under `app/api/auth/`, starts with `// public: <reason>` and validates its input.
5. **Nothing extra is needed to build here.** These files create the auth client on first use, so `npm run check` and `npm run build` pass in a session that has no auth settings. Real sign-in is tested on the live site: after shipping, sign up, sign out, sign in, and try a private page while signed out.
6. **Give existing tables an owner.** If the database came first, this slice's migration adds `user_id` to each table that holds a person's data and assigns the existing rows to the owner's new account.

## Rules for every route and query

- **Every private API route is built with `withUser()`.** A handler made this way only runs for a signed-in caller and is handed the user; it cannot forget to check. A route anyone may call starts with `// public: <reason>` instead. `npm run check` fails anything else.
  ```ts
  export const GET = withUser(async (req, user) => {
    const notes = await query("select id, body from notes where user_id = $1", [user.id]);
    return Response.json(notes);
  });
  ```
- **No server actions.** A `"use server"` function is an endpoint anyone can call, and it does not pass through the route check. Forms post to a route under `app/api`. `npm run check` fails any file that declares one.
- **Pages use `currentUser()`.** A page that shows a person's data lives under `app/app/`, calls it on the server, and sends a signed-out visitor to sign-in. Run `npm run build` after adding one; a page outside a loading boundary fails there, not at runtime.
- **Whose row is it.** Every query for a person's data filters by `user.id` from the session. Never by an id from the URL, the query string, or the body alone: load the row, compare its `user_id` to `user.id`, and only then return or change it. Writes and deletes re-check, every call.
- **A role grants nothing by itself.** If some people may see others' data (a manager, a teammate), that is a relationship stored in the database and checked on the server in one function, never a flag the caller sends.
- **The proxy is a convenience.** `proxy.ts` sends signed-out visitors to the sign-in page for the paths it lists. It is never the lock; `withUser()` is.
- **Test the boundary.** For each new route, a test proves that a signed-out caller gets 401 and that user A cannot read user B's row. Write it by breaking the check once and watching the test go red.
- **Deleting an account deletes its data.** Tables cascade from the user (skill `add-database`).

## Review

The accounts slice, and every slice after it that adds a route or a query, gets the `security-reviewer`. This is also the natural moment to offer the owner preview-first shipping (skill `ship`): once other people can sign in, a broken deploy has an audience.
