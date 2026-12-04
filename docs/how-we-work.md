# How we work

One person owns this app. Claude does the building. The work moves in small slices, each one live before the next begins. The repo holds the record: what the app is for, what has shipped, what is next, and why.

This is a simplified version of how Tom Cortese ran product teams, and of how he runs teams of people and agents now. Two ideas carry it. Authors do not review their own work. And nothing is real until a person can touch it.

```
idea
  │   vision skill: draw it out, challenge it, sketch the architecture
  ▼
docs/vision.md + docs/architecture.md            ── owner says "that's it"
  │   slice skill: one file, one contrarian read
  ▼
docs/slices/NN-name.md  (the ask + the plan)     ── owner says "build it"
  │   build on the session branch, with tests
  ▼
npm run check green                              ── verifier (and security-reviewer) pass
  │   npm run ship
  ▼
live on the internet                             ── owner opens it and reacts
  │
  └── the reaction is the next slice
```

## Who does what

**The owner** brings the idea and the taste, and decides at four gates: the vision, each slice before it is built, how the app looks, and anything that spends money, deletes data, or is hard to undo. Between gates the owner can walk away; Claude keeps working, and the session keeps running.

**Claude** writes the slice, builds it, checks it, ships it, and keeps the docs true. Claude speaks plainly: real terms, each explained once, errors shown and explained instead of hidden. One style holds for every word, to the owner, in the repo, on GitHub, and on the live site: skill `writing-style`. Other skills hold the rest of the craft: design, screens, findability, databases, sign-in, and public data.

**Three review agents** run in fresh contexts. They are told what to read and never what to conclude, because a reviewer who has heard the author's reasoning inherits the author's blind spots.

| Reviewer | Runs | Asks |
|---|---|---|
| `contrarian-reviewer` | once on the vision; once on each slice file, the ask and the plan together, before it is built; on a diff that grew past its slice | Would building this, this way, be a mistake? |
| `verifier` | on every slice, after the build, before ship | Is it actually done, and can I break it? |
| `security-reviewer` | when a slice touches data, accounts, keys, money, or outside input: on the plan before the build, and on the diff after it; and in full before the owner shares the link widely | Could someone misuse this? |

One round each. If Claude and a reviewer still disagree after Claude's fixes, the disagreement goes to the owner in one sentence, and the owner decides.

## Slices

A slice is the smallest piece the owner can open on the live site and react to. It is a unit of feedback, not of time.

- **Slice 1 has no database and no sign-in** unless the idea is meaningless without them. Its job is to put something real of the idea in the owner's hands fast.
- **A database and accounts arrive as their own slices**, when a slice needs to remember something across visits or needs to know who someone is. Each gets a security review.
- **So does every other tool.** The stack starts as Vercel and GitHub and grows slowly: Neon, then Cloudflare or Resend if a slice needs what they do, then a public data source. Before adding anything, Claude checks whether a tool already in use can do the job. The fewest tools that do the most is the goal; every tool is another account, bill, and key to look after.
- **The design system is slice 2 or 3**, once there is a working screen worth dressing. Until then the neutral starter tokens hold the line.
- **When a slice grows, cut it.** What works ships; the rest goes to the parking lot. "The core is live and the rest is a better next slice" is a win.

Every slice has one file in `docs/slices/` (template in `docs/slices/README.md`), short enough to read in three minutes. It has two parts with different rules:

- **The ask** is the owner's: what a person can do, the checks that prove it, what is left out. It freezes at their yes.
- **The plan** is the builder's: how it will be built, written in plan mode after reading the code. The owner is not asked to judge it. A reviewer reads it before any code is written, and it is updated in the same commit whenever the build diverges.

One file, because there is one owner. A team with a separate product owner and engineer would split them, and the `slice` skill says how to when this project gets there.

## Shipping

Early on, every slice goes straight to the live site. `npm run ship` runs the check and the build, merges the session's branch into `main`, and waits until the live site reports the new build. A person cannot be hurt by a bug in an app nobody else uses yet, and speed of feedback is worth more than ceremony.

That changes when the stakes do. Once the app has real users, holds data someone would miss, or handles sign-in, Claude offers **preview-first**: the slice goes to a private preview address, the owner approves it there, and only then does it reach the live site. It is one sentence to switch, `docs/status.md` records which mode the project is in, and from then on a hook pauses every ship for the owner's yes.

When a ship goes wrong, the previous version goes back first (Vercel keeps every deployment, and rolling back takes seconds) and the diagnosis comes second. A database migration is the one thing that does not roll back, which is why migrations only ever add.

## What must hold, and what holds it

Advice can be forgotten. The rules that matter most are held by code that runs every time:

| Rule | Held by |
|---|---|
| No secret is written to a file or read from one | a hook, and `npm run check` |
| A private API route cannot run for a signed-out caller; no server actions | `withUser()`, and `npm run check` |
| Colors come from the tokens | `npm run check` |
| Words use American spelling | `npm run check` |
| Nothing is pushed straight to `main`; no force pushes; no skipped checks | a hook |
| A committed migration is never edited | a hook |
| A migration that destroys data waits for the owner's yes | a hook that asks |
| In preview-first mode, going live waits for the owner's yes | a hook that asks |
| A change to data or access code ships with a security review on record | `npm run ship` |
| The guards themselves work | `scripts/guards.test.mjs`, run by `npm run check` |

The two hooks read commands and file edits as text. They stop the plain form of each mistake, written bare, behind a wrapper, or inside a longer line; `scripts/guards.test.mjs` lists the forms they are held to. They are a seatbelt, not a sandbox: a command assembled from a variable, or a script written to disk and then run, is invisible to anything that reads text. What contains the damage is that sessions run on a throwaway cloud machine and the project lives in GitHub, where every commit can be restored.

Everything else in this document is practice: the reviewers, the slice size, the gates in conversation. Claude follows it because `CLAUDE.md` and the skills say to, and the owner can always ask, "Did the reviewers run?"

## The record

| File | Holds | Changes |
|---|---|---|
| `docs/vision.md` | who it is for, the one thing it must do, what would make it a failure | rarely |
| `docs/architecture.md` | how the app works now and what it will need later | with the code it describes |
| `docs/slices/NN-name.md` | one slice: what, proof, what is left out, how, review history | until it ships, then frozen |
| `docs/status.md` | the live address, what is happening now, what is next, the parking lot, and every slice shipped | every session |
| `docs/design.md` | the design system, once the design slice has run | when the look changes |
| `docs/lessons.md` | mistakes worth not repeating, each with the guard it added | append only |
| `CLAUDE.md` | the one page every session loads | when Claude repeats a mistake |
| `REVIEW.md` | how reviews are done and what counts as serious | when a review misses something or nags |

## What this leaves out, on purpose

This is a harness for one owner building something of their own. A team shipping to customers would add what is missing here, and should:

- **A person at the production gate.** Early on, Claude merges and deploys by itself after the checks and reviewers pass. Preview-first restores the gate when the stakes rise.
- **Continuous integration and evals of the harness.** There is no pipeline re-running the checks on every push and no test suite measuring whether Claude still follows these instructions after they change. The fresh-context verifier and Vercel's own build stand in.
- **Monitoring.** Nobody is paged. The owner opens the link after every slice, which is enough for an app with one user and not for one with a hundred.
- **Organization-wide controls.** No managed settings, no change management. If this project moves onto a company's Claude plan, its administrators' settings come first.

## Getting better

A mistake made twice becomes a guard, the cheapest one that would have prevented it: a test, a check, a hook, a line in `CLAUDE.md`. Advice can be forgotten; a check cannot. Skill: `log-lesson`.
