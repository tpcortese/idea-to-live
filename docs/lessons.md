# Lessons

Append only. Each entry names the guard it added, so the same mistake cannot happen quietly twice. Skill: `log-lesson`.

## Carried in with the kit

These were learned on other projects and are already built into this repo.

- **A route nobody decided was public is how small apps leak data.** Guard: `npm run check` fails any API route that neither calls `requireUser()` nor starts with `// public: <reason>`.
- **Signed in does not mean allowed.** Knowing who someone is says nothing about whose data they may read. Guard: every query for a user's rows filters by that user's id; the security reviewer walks each route with someone else's id.
- **A color written in a component is a redesign waiting to break.** Guard: `npm run check` fails raw colors outside `app/globals.css`.
- **"Done" without evidence is a guess.** Guard: the verifier re-runs the check in a fresh context; "live" means `npm run ship` printed `LIVE`.
- **A preview build must never change the live database.** Guard: `scripts/migrate.mjs` refuses to run on a Vercel preview build.
- **A reviewer told what to conclude will conclude it.** Guard: reviewers are briefed on what to read, never on the verdict.
