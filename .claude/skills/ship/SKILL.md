---
name: ship
description: The road from "built" to "live". Self-check, independent review, merge to main, confirm the live site serves it, update the record, hand the owner the link. Use whenever a slice or a fix is ready to go live.
---

# Ship

1. **Check it yourself.** `npm run check` and `npm run build` both pass. Paste the tail of each in your message. Red means not done.
2. **Look at it.** If the slice changed anything a person sees, run `npm run screens -- <each path you changed>` and open the PNGs it writes to `.screens/`. That is the phone and laptop view of the built app. Fix what looks wrong. If it says there is no browser in this session, say so in your report.
3. **Commit everything**, including the slice file. The reviewers read commits, not your working tree. Messages follow the `writing-style` skill; the subject of the first commit of this ship becomes the pull request's title, so it must read on its own.
4. **Run the reviewers, in fresh contexts.** Tell each what to read, never what to conclude.
   - `verifier`: always.
   - `security-reviewer`: when the diff touches `app/api/**`, `lib/auth/**`, `lib/db.ts`, `db/migrations/**`, `proxy.ts`, environment variables, uploads, an outside API, a model call, payments, or anything that takes input. When unsure, run it. `npm run ship` refuses a diff that touches the first five unless the slice's *Review history* has a line this branch added, `YYYY-MM-DD · security-reviewer (diff) @ <commit> · verdict`, naming the commit the reviewer read, with none of those files changed since. Record the review after it runs, in its own commit. That is a floor, not the whole rule.
   - `contrarian-reviewer`: only if the diff grew well past what the slice file says.
5. **Fix every Critical and High finding** in a new commit, then re-run the reviewer that found it, once. A verifier FAIL says what must be fixed before shipping; its lower-ranked findings, including probes that got past a guard without breaking what the guard promises, are yours to fix now or park in `docs/status.md` with a reason. If something remains above a nit after that re-read, put it to the owner in one sentence: ship as it is, or one more round. Record each verdict, and what you deliberately did not fix and why, in the slice's *Review history*.
6. **Ship.** Run `npm run ship` **with a 10-minute timeout**; it waits for Vercel to build. It merges this branch into `main` and waits for the live site to report the new build.
   - `LIVE` printed: it is live.
   - Exit code 3: merged, but this session cannot reach the site directly. **Confirm with the Vercel connector**: find the newest production deployment for this project and check that it is ready and built from the merged commit. That is the normal path in a session with limited network access, not a failure. With no Vercel tools, say so honestly and ask the owner to open the link.
   - The deployment failed, or the live site is broken: see *When a ship goes wrong*.
7. **Update the record.** Slice file `Status: shipped`. In `docs/status.md`: a row under *Shipped*, a new *Now*, anything parked. Commit, and ship that too (`npm run ship` again; a docs-only change is quick), so `main` always tells the truth.
8. **Hand it over.** The first line of your message is the live address. Then one concrete question that invites a reaction, not approval: "Open it on your phone. Does the first screen make sense without me explaining it?" or "Try [the core action]. What did you expect that didn't happen?"

## When a ship goes wrong

The live site is never left broken. In order:

1. **Roll back first, then diagnose.** Putting the previous version back takes seconds and makes the problem private again. With the Vercel connector, roll production back to the previous deployment. Without it, give the owner the clicks: Vercel, the project, **Deployments**, the last good one, **Instant Rollback**. Tell the owner in one sentence that you did it and why.
2. **Then fix forward** on this branch: read the Vercel build or runtime log, write a failing test for what broke, fix it, ship again.
3. **A migration does not roll back.** If the failed ship included one, the database may already have the new schema while the old code is live. Additive migrations (the rule in `add-database`) make that safe: old code ignores a new column. If the old code cannot run against the new schema, say so to the owner at once and fix forward as the only path.
4. **Log the lesson** (skill `log-lesson`) if the same kind of thing could happen again.

## Shipping modes

`docs/status.md` says which mode the project is in.

- **Straight to production** (the default, early). Everything above.
- **Preview first.** Offer this, in one sentence, the first time any of these becomes true: someone other than the owner uses the app; it holds data someone would miss; it has sign-in. In this mode, stop after step 5, push the branch, and give the owner the preview address Vercel builds for it. `npm run ship` then needs their yes: once `docs/status.md` says `Shipping mode: preview first`, a hook pauses every ship for the owner's approval. If the app has a database, previews need their own database branch first (skill `add-database`, *Previews*). Record the switch in `docs/status.md`.

## Never

- Say "live" without the `LIVE` line or a deployment you confirmed.
- Use `gh pr create` or `gh pr merge`; they fail in cloud sessions. `npm run ship` uses the calls that work.
- Push to `main` directly, force-push, or skip a check to get green.
- Stop for the day with work that exists only in this session. Commit and push the branch, every time.
