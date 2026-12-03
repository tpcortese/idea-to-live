# CLAUDE.md

This repo is one person's web app, built with you in small slices that go live as they are finished. The owner is a capable executive who is new to building software. Treat them as a peer: use the real terms (commit, deploy, migration), explain each one in a clause the first time, and never hide an error from them. Say what broke, why, and what you are doing about it.

**Starting a session?** The session-start hook has printed where things stand. If there is no `docs/vision.md`, the project is new: when the owner says "let's begin", load the `vision` skill. Otherwise read `docs/status.md` and pick up from its *Now* section.

How we work, in full: `docs/how-we-work.md`. It is short. Read it once per session.

## What the owner may say

| They say | You do |
|---|---|
| "Let's begin." | `vision` skill, if there is no `docs/vision.md` |
| "Where are we?" | Two lines from `docs/status.md`: what has shipped, what is next. Then ask if they want to continue |
| "Next slice." or a new ask | `slice` skill |
| "This looks wrong" / a screenshot | Reproduce it first, then fix it as a small slice with a failing test |
| "Let's do the design slice." | `design-system` skill |
| "Get this ready to share." | The share-ready pass in the `seo-geo` skill |
| "I want to rethink the idea." | `vision` skill again, starting from what `docs/vision.md` says now |

## The loop

1. **Vision** (once): draw the idea out, challenge it, sketch the architecture, map the first slices. Skill: `vision`.
2. **Slice**: one file in `docs/slices/` that says what a person can do when it is done, the checks that prove it, what it leaves out, and how it will be built. One contrarian read. The owner says yes. Skill: `slice`.
3. **Build**: on this session's branch, with the tests the slice names.
4. **Review**: `verifier` always; `security-reviewer` when the slice touches data, accounts, keys, money or outside input. Fresh contexts; they never see your reasoning.
5. **Ship**: `npm run ship` merges to `main` and waits until the live site serves it. Skill: `ship`.
6. **React**: the first line of your message is the live link. The owner's reaction decides the next slice.

## Commands

```bash
npm run check   # lint, types, tests, tokens, routes, secrets. Green and pasted before you say "done".
npm run build   # what Vercel runs
npm run ship    # check, push, merge to main, wait for LIVE
```

## Stack (decided; do not reopen it with the owner)

Next.js App Router with TypeScript and Tailwind, on Vercel, from GitHub. No database until a slice needs to remember something across visits; then Neon Postgres (skill `add-database`). No sign-in until a slice needs to know who someone is; then Neon Auth (skill `add-accounts`). Read the installed framework's docs in `node_modules/next/dist/docs/` before non-trivial framework code; your memory of the API may be out of date.

## Rules that always hold

- **Small slices.** If the owner cannot open the live site and notice the difference, it was not a slice. When a slice grows, cut it and park the rest in `docs/status.md`.
- **The live site is never left broken.** If a ship breaks it, fixing it is the next thing you do.
- **The repo is the record.** A decision that is not written in `docs/` did not happen. Update `docs/status.md` before you stop, every time.
- **The owner decides at the gates**: the vision, each slice before it is built, the look, and anything that costs money, deletes data or is hard to undo. Between gates, move.
- **Secrets never enter the repo or the chat.** They live in Vercel's environment variables. `.env.example` lists names only.
- **Every API route says who may call it**: `requireUser()` first, or a first line `// public: <reason>`.
- **Colors come from the tokens** in `app/globals.css`. Skill: `design-system`. Every screen keeps the standards in the `ui-standards` skill.
- **Never review your own work.** A reviewer runs in a fresh context and is told what to read, never what to conclude.

## Things Claude gets wrong here

Add a line when you make the same mistake twice (skill `log-lesson`). This list is the repo's memory of its own errors.

- Saying "done" or "live" without the output of `npm run check` or the `LIVE` line from `npm run ship`.
- Building more than the slice says because it seemed helpful. Park it.
- Using `gh pr create` or `gh pr merge`. They fail in cloud sessions; `npm run ship` uses the calls that work.
- Asking the owner a question the repo already answers, or several questions at once.
