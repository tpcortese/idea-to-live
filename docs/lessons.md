# Lessons

Append only. Each entry names the guard it added, so the same mistake cannot happen quietly twice. Skill: `log-lesson`.

## Carried in with the kit

These were learned on other projects and are already built into this repo.

- **A route nobody decided was public is how small apps leak data.** Guard: `npm run check` fails any API route that is neither built with `withUser()` nor starts with `// public: <reason>`, and fails any server action.
- **Signed in does not mean allowed.** Knowing who someone is says nothing about whose data they may read. Guard: every query for a user's rows filters by that user's id; the security reviewer walks each route with someone else's id.
- **A color written in a component is a redesign waiting to break.** Guard: `npm run check` fails raw colors outside `app/globals.css`.
- **"Done" without evidence is a guess.** Guard: the verifier re-runs the check in a fresh context; "live" means `npm run ship` printed `LIVE`.
- **A check that looks for a word can be satisfied by the word.** An earlier route check passed any file containing the name of the sign-in function, including one that called it and ignored the answer. Guard: private routes are built with a wrapper that cannot run without a user, and `scripts/guards.test.mjs` holds every guard to the cases that once got through.
- **A preview build must never change the live database.** Guard: the migration runner that the `add-database` skill installs refuses to run on a Vercel preview build.
- **Work that is not pushed does not exist.** A new session starts from `main` and cannot see what an expired session left behind. Guard: the session-start hook lists unshipped branches; the vision and every status update ship to `main` as soon as they are written.
- **Putting the old version back comes before finding out why.** Guard: the ship skill rolls back first.
- **A reviewer told what to conclude will conclude it.** Guard: reviewers are briefed on what to read, never on the verdict.

## 2026-12-02: An outside reviewer found bugs in this kit's own guards that its checks had passed
- **What happened:** an automated review of the kit's first pull requests found a dozen defects. Most were in its own guards: a failure branch that had never run, patterns tested only on the examples their author thought of, an exemption that covered a whole folder when one file needed it, two pieces of code that read the same flag differently, a record check any old line could satisfy. A few were instructions that contradicted the code they described.
- **Why:** every check here compared the work with something else (the slice, the threat list, the standards). Nothing read the code on its own terms and ran the inputs its author had not.
- **Guard added:** the verifier's "break it" step and `REVIEW.md` pass 5; the rule in `CLAUDE.md` that a guard ships with a test that makes it fire; `scripts/guards.test.mjs`, which holds every guard to each case that got through.
