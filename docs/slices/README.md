# Slices

One file per slice, named `NN-short-name.md`, where `NN` is one past the highest number in this folder. Short enough to read in three minutes. The `slice` skill writes it.

## Template

```markdown
# NN. <What a person can do, in a few words>

Status: draft | ready | building | shipped | dropped
Date: YYYY-MM-DD

## What a person can do when this is done

One sentence, in the words that person would use.

## Size

- One slice, or several? (If it cannot be shown to a person in one sitting, split it.)
- Does it touch data, accounts, keys, money or outside input? (If yes: security-reviewer reads the diff.)
- What must the owner decide first?
- What is missing from the ask?

## The checks that prove it

Few enough to read, specific enough to run. Include the unhappy paths that matter
(empty, error, signed out) and, for a public page, the findability line.

- [ ] ...

## What this leaves out

Each item also goes to the parking lot in docs/status.md.

## How it will be built

Written after reading the code. The files to touch, the order, and which check proves each step.

## Review history

YYYY-MM-DD · contrarian-reviewer · verdict · what changed because of it
```
