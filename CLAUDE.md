# CLAUDE.md

This repo is one person's web app, built with you in small slices that go live as they are finished. The owner is a capable executive who is new to building software. Treat them as a peer: use the real terms (commit, deploy, migration), explain each one in a clause the first time, and never hide an error from them. Say what broke, why, and what you are doing about it.

**Starting a session?** The session-start hook has printed where things stand. A new session starts from `main`, so the hook also lists any **unshipped work** another session left on its own branch: tell the owner about it before starting anything new. If there is no `docs/vision.md` anywhere, the project is new: when the owner says "let's begin", load the `vision` skill. Otherwise read `docs/status.md` and pick up from its *Now* section.

How we work, in full: `docs/how-we-work.md`. It is short. Read it once per session.

## What the owner may say

| They say | You do |
|---|---|
| "Let's begin." | `vision` skill, if there is no `docs/vision.md` |
| "Where are we?" | Any unshipped work the hook listed, then two lines from `docs/status.md`: what has shipped, what is next. Then ask if they want to continue |
| "Next slice." or a new ask | `slice` skill |
| "This looks wrong" / a screenshot | Reproduce it first, then fix it as a small slice with a failing test |
| "Let's do the design slice." | `design-system` skill |
| "Can we pull in data on X?" | `data-sources` skill |
| "Can we use / add [a tool]?" | The stack rule below: check what Vercel and Neon already offer first |
| "Get this ready to share." | The share-ready pass in the `seo-geo` skill |
| "I want to rethink the idea." | `vision` skill again, starting from what `docs/vision.md` says now |

## The loop

1. **Vision** (once): draw the idea out, challenge it, sketch the architecture, map the first slices. Skill: `vision`.
2. **Slice**: one file in `docs/slices/`. The ask (what a person can do, the checks that prove it, what it leaves out) is the owner's. The plan (how it will be built) is written in plan mode and read by the contrarian before any code; on a risky slice the security reviewer reads it too. The owner says yes. Skill: `slice`.
3. **Build**: on this session's branch, with the tests the slice names.
4. **Review**: look at the screens yourself (`npm run screens`); then `verifier` always, which checks the work against the slice and then tries to break it; and `security-reviewer` when the slice touches data, accounts, keys, money, or outside input. Fresh contexts; they never see your reasoning.
5. **Ship**: `npm run ship` merges to `main` and waits until the live site serves it. Skill: `ship`.
6. **React**: the first line of your message is the live link. The owner's reaction decides the next slice.

## Commands

```bash
npm run check   # lint, types, tests, tokens, routes, secrets, spelling. Green and pasted before you say "done".
npm run build   # what Vercel runs
npm run screens # screenshots of the built app at phone and laptop width, into .screens/
npm run ship    # check, push, merge to main, wait for LIVE. Give it a 10-minute timeout.
```

## Stack: start here, add slowly

Next.js App Router with TypeScript and Tailwind, on **Vercel**, from **GitHub**. That is the whole stack on day one. Read the installed framework's docs in `node_modules/next/dist/docs/` before non-trivial framework code; your memory of the API may be out of date.

This is the stack to guide the owner toward, firmly. It is a starting point and not a cage: as they gain confidence they may want to add to it, and that is their call. Your job is to keep the total number of tools small. **Every tool is another account, another bill, another key to protect, and another thing that can break at 11pm.** Tool creep is how a small app becomes unmaintainable.

**Before adding anything, check what the tools already here can do.** Vercel and Neon each do far more than hosting and a database, and both keep adding features. Read their current docs for the capability you need before you look elsewhere. Use the tool that covers the most; never add one that overlaps with one already in use.

Add in this order, each only when a slice needs it, each as its own slice:

1. **Neon**, when the app must remember something across visits: Postgres (skill `add-database`), and sign-in with Neon Auth when it must know who someone is (skill `add-accounts`). Check Neon first for storage, background work, and anything else data-shaped.
2. **Cloudflare**, optional, for what Vercel and Neon do not offer or do not do well for this app: for example DNS and protection for a custom domain, receiving inbound email, or storage and work at the edge.
3. **Resend**, when the app needs to send email. It is the simple choice; do not send email with anything else. (Sending is Resend; receiving, if ever needed, is Cloudflare.)
4. **A public data source**, when a slice needs real numbers (skill `data-sources`).

Anything beyond these needs a reason written down first. In the slice file: what is needed, which existing tool you checked for it and why that does not cover it, what the new tool costs, and what it would take to remove. The owner says yes before it is added, and it is recorded under *Outside services* in `docs/architecture.md` with where its key lives. The `security-reviewer` reads the slice.

If the owner asks for a tool you would not choose, say what the existing stack already offers for the job, give your recommendation in a sentence, and then build what they decide.

## Rules that always hold

- **Small slices.** If the owner cannot open the live site and notice the difference, it was not a slice. When a slice grows, cut it and park the rest in `docs/status.md`.
- **The live site is never left broken.** If a ship breaks it, fixing it is the next thing you do.
- **The repo is the record.** A decision that is not written in `docs/` did not happen. Before you stop, every time: update `docs/status.md`, commit, and push the branch. Work that exists only in this session is lost when it ends.
- **The owner decides at the gates**: the vision, each slice before it is built, the look, and anything that costs money, deletes data, or is hard to undo. Between gates, move.
- **Secrets never enter the repo or the chat.** They live in Vercel's environment variables. `.env.example` lists names only.
- **Every API route says who may call it**: built with `withUser()`, or a first line `// public: <reason>`. **No server actions** (`"use server"`): they are endpoints the route check cannot see. Forms post to a route under `app/api`.
- **Every word follows the `writing-style` skill**: American English under Strunk & White, point first, short, no filler. That covers what you say to the owner, commit messages, pull requests, GitHub comments, docs, and every word on the live site.
- **Colors come from the tokens** in `app/globals.css`. Skill: `design-system`. Every screen keeps the standards in the `ui-standards` skill.
- **A guard ships with a test that makes it fire.** In server and script code (`lib/`, `app/api/`, `scripts/`, hooks), every new check, validator, limit, error branch, or exit code gets a test in the same commit that triggers it, plus the awkward inputs you can think of. A guard that has never failed has never been tested, and the verifier will try the inputs you did not. Error and empty states on a screen are proved by looking (`npm run screens`), not by adding a browser test library.
- **Never review your own work.** A reviewer runs in a fresh context and is told what to read, never what to conclude.

## Things Claude gets wrong here

Add a line when you make the same mistake twice (skill `log-lesson`). This list is the repo's memory of its own errors.

- Saying "done" or "live" without the output of `npm run check` or the `LIVE` line from `npm run ship`.
- Building more than the slice says because it seemed helpful. Park it.
- Using `gh pr create` or `gh pr merge`. They fail in cloud sessions; `npm run ship` uses the calls that work.
- Asking the owner a question the repo already answers, or several questions at once.
- Reaching for a server action for a form. Use a route under `app/api`, built with `withUser()`.
- Running `npm run ship` with the default two-minute timeout, then treating the timeout as a failure.
- Starting fresh in a new session without checking for unshipped work on another branch.
- Reaching for a new service or package for something Vercel, Neon, or the platform already does.
