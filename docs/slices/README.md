# Slices

One file per slice, named `NN-short-name.md`, where `NN` is one past the highest number in this folder. Short enough to read in three minutes. The `slice` skill writes it.

The file has two parts with different rules. **The ask** is the owner's: it freezes at their yes. **The plan** is the builder's: it is read by a reviewer before any code is written, and updated in the same commit whenever the build diverges from it.

## Template

```markdown
# NN. <What a person can do, in a few words>

Status: draft | ready | building | shipped | dropped
Date: YYYY-MM-DD

# The ask (frozen at the owner's yes)

## What a person can do when this is done

One sentence, in the words that person would use.

## Size

- One slice, or several? (If it cannot be shown to a person in one sitting, split it.)
- Does it touch data, accounts, keys, money or outside input? (If yes: security-reviewer reads the plan before the build and the diff after it.)
- What must the owner decide first?
- What is missing from the ask?

## The checks that prove it

Few enough to read, specific enough to run. Include the unhappy paths that matter
(empty, error, signed out) and, for a public page, the findability line.

- [ ] ...

## What this leaves out

Each item also goes to the parking lot in docs/status.md.

# The plan (kept true to the code)

## How it will be built

Written in plan mode, after reading the code. The files to touch, the order, and
which check proves each step. Clear enough that a session with no conversation
behind it could build from it.

# Review history

YYYY-MM-DD · contrarian-reviewer · verdict · what changed because of it
YYYY-MM-DD · security-reviewer (plan) · verdict · what changed because of it
YYYY-MM-DD · verifier · verdict
YYYY-MM-DD · security-reviewer (diff) @ <commit it read> · verdict · what was fixed, what was not and why
```
