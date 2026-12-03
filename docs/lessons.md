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
- **Reviewers who check the work against the plan do not find what is wrong with the code itself.** An outside review of this kit found nine bugs three reviewers had passed: failure branches that never ran, rules tested only on the author's examples, exemptions wider than their reason, two parsers of one flag that disagreed. Guard: the verifier's "break it" pass (`REVIEW.md`, pass 5), and the rule that a guard ships with a test that makes it fire.
- **A reviewer told what to conclude will conclude it.** Guard: reviewers are briefed on what to read, never on the verdict.
