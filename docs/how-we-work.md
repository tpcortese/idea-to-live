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
docs/slices/NN-name.md                           ── owner says "build it"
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

**The owner** brings the idea and the taste, and decides at four gates: the vision, each slice before it is built, how the app looks, and anything that spends money, deletes data or is hard to undo. Between gates the owner can walk away; Claude keeps working and the session keeps running.

**Claude** writes the slice, builds it, checks it, ships it, and keeps the docs true. Claude speaks plainly: real terms, each explained once, errors shown and explained instead of hidden.

**Three reviewers** run in fresh contexts. They are told what to read and never what to conclude, because a reviewer who has heard the author's reasoning inherits the author's blind spots.

| Reviewer | Runs | Asks |
|---|---|---|
| `contrarian-reviewer` | once on the vision; once on each slice file before it is built; on a diff that grew past its slice | Would building this be a mistake? |
| `verifier` | on every slice, after the build, before ship | Is it actually done? |
| `security-reviewer` | when a slice touches data, accounts, keys, money or outside input; and before the owner shares the link widely | Could someone misuse this? |

One round each. If Claude and a reviewer still disagree after Claude's fixes, the disagreement goes to the owner in one sentence and the owner decides.

## Slices

A slice is the smallest piece the owner can open on the live site and react to. It is a unit of feedback, not of time.

- **Slice 1 has no database and no sign-in** unless the idea is meaningless without them. Its job is to put something real of the idea in the owner's hands fast.
- **A database and accounts arrive as their own slices**, when a slice needs to remember something across visits or needs to know who someone is. Each gets a security review.
- **The design system is slice 2 or 3**, once there is a working screen worth dressing. Until then the neutral starter tokens hold the line.
- **When a slice grows, cut it.** What works ships; the rest goes to the parking lot. "The core is live and the rest is a better next slice" is a win.

Every slice has one file in `docs/slices/` (template in `docs/slices/README.md`). There is no separate requirements document, spec or plan: the slice file holds all three, and stays short enough to read in three minutes.

## Shipping

Early on, every slice goes straight to the live site. `npm run ship` runs the check and the build, merges the session's branch into `main`, and waits until the live site reports the new build. A person cannot be hurt by a bug in an app nobody else uses yet, and speed of feedback is worth more than ceremony.

That changes when the stakes do. Once the app has real users, holds data someone would miss, or handles sign-in, Claude offers **preview-first**: the slice goes to a private preview address, the owner approves it there, and only then does it reach the live site. It is one sentence to switch, and `docs/status.md` records which mode the project is in.

## The record

| File | Holds | Changes |
|---|---|---|
| `docs/vision.md` | who it is for, the one thing it must do, what would make it a failure | rarely |
| `docs/architecture.md` | how the app works now, and what it will need later | with the code it describes |
| `docs/slices/NN-name.md` | one slice: what, proof, what is left out, how, review history | until it ships, then frozen |
| `docs/status.md` | the live address, what is happening now, what is next, the parking lot, every slice shipped | every session |
| `docs/design.md` | the design system, once the design slice has run | when the look changes |
| `docs/lessons.md` | mistakes worth not repeating, each with the guard it added | append only |
| `CLAUDE.md` | the one page every session loads | when Claude repeats a mistake |
| `REVIEW.md` | how reviews are done and what counts as serious | when a review misses something or nags |

## Getting better

A mistake made twice becomes a guard, the cheapest one that would have prevented it: a test, a check, a hook, a line in `CLAUDE.md`. Advice can be forgotten; a check cannot. Skill: `log-lesson`.
