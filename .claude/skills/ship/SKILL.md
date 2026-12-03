---
name: ship
description: The road from "built" to "live". Self-check, independent review, merge to main, confirm the live site serves it, update the record, hand the owner the link. Use whenever a slice or a fix is ready to go live.
---

# Ship

1. **Check it yourself.** `npm run check` and `npm run build` both pass. Paste the tail of each in your message. Red means not done.
2. **Commit everything**, including the slice file. The reviewers read commits, not your working tree.
3. **Run the reviewers, in fresh contexts.** Tell each what to read, never what to conclude.
   - `verifier`: always.
   - `security-reviewer`: when the diff touches `app/api/**`, `lib/auth/**`, `lib/db.ts`, `db/migrations/**`, `proxy.ts`, environment variables, uploads, an outside API, a model call, payments, or anything that takes input. When unsure, run it.
   - `contrarian-reviewer`: only if the diff grew well past what the slice file says.
4. **Fix every Critical and High finding** in a new commit, then re-run the reviewer that found it, once. If something remains above a nit after that re-read, put it to the owner in one sentence: ship as it is, or one more round. Record what you deliberately did not fix, and why, in the slice's *Review history*.
5. **Ship.** `npm run ship`. It merges this branch into `main` and waits for the live site to report the new build.
   - `LIVE` printed: it is live.
   - Exit code 3: merged, but this session cannot reach the site. Confirm the deployment with the Vercel connector if you have it; otherwise say so honestly and ask the owner to open the link.
   - Anything else: read the output, look at the Vercel deployment's build log, fix forward. The live site is never left broken.
6. **Update the record.** Slice file `Status: shipped`. In `docs/status.md`: a row under *Shipped*, a new *Now*, anything parked. Commit and ship that with the next change, or run `npm run ship` again if you are stopping here.
7. **Hand it over.** The first line of your message is the live address. Then one concrete question that invites a reaction, not approval: "Open it on your phone. Does the first screen make sense without me explaining it?" or "Try [the core action]. What did you expect that didn't happen?"

## Shipping modes

`docs/status.md` says which mode the project is in.

- **Straight to production** (the default, early). Everything above.
- **Preview first.** Offer this, in one sentence, the first time any of these becomes true: someone other than the owner uses the app; it holds data someone would miss; it has sign-in. In this mode, stop after step 4, push the branch, and give the owner the preview address Vercel builds for it. `npm run ship` runs only on their "ship it". If the app has a database, previews need their own database branch first (skill `add-database`, *Previews*). Record the switch in `docs/status.md`.

## Never

- Say "live" without the `LIVE` line or a deployment you confirmed.
- Use `gh pr create` or `gh pr merge`; they fail in cloud sessions. `npm run ship` uses the calls that work.
- Push to `main` directly, force-push, or skip a check to get green.
