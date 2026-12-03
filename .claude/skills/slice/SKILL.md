---
name: slice
description: Turn the next thing to build into a slice file that is ready to build, with one contrarian read and the owner's yes. Use when the owner names the next thing they want, reports something that confused them on the live site, or says "next slice"; and at the end of the vision skill for slice 1.
---

# Slice: from an ask to something ready to build

A slice is the smallest piece the owner can open on the live site and react to. This skill writes its one file, `docs/slices/NN-short-name.md`, from the template in `docs/slices/README.md`.

## Steps

1. **Size the ask.** Answer the four questions under *Size* in the template, in the file, before anything else:
   - One slice or several? If it cannot be shown to a person in one sitting, split it and say how.
   - Does it touch data, accounts, keys, money or outside input? If yes, the `security-reviewer` reads the diff before it ships.
   - What must the owner decide first? Ask that now, one question, as a choice with your recommendation.
   - What is missing from the ask? Never fill a gap silently; state your assumption so they can correct it.
2. **Check whether it needs something new.**
   - Needs to remember something across visits or between people → this is the database slice. Load `add-database`. Tell the owner in a sentence why now.
   - Needs to know who someone is → this is the accounts slice. Load `add-accounts`.
   - First real look and feel, or the owner says it looks generic → this is the design slice. Load `design-system`.
   - Each of these is its own slice. Never fold one silently into a feature.
3. **Write the file.** One sentence for what a person can do. A handful of checks that prove it, specific enough to run, including the unhappy paths that matter. What it leaves out, and add those to the parking lot in `docs/status.md`. Load `ui-standards` when the slice shows anything to a person, and `seo-geo` when it adds a page a stranger could land on; their requirements go in as checks, not as an afterthought.
4. **One contrarian read.** Invoke `contrarian-reviewer` on the slice file: "Read docs/slices/NN-name.md and report." Take what is right. Say why for what is not. Record the verdict and what changed under *Review history*. One round. If you still disagree, put it to the owner in one sentence.
5. **Plan it inside the file.** Read the code the slice touches, then write *How it will be built*: the files, the order, and which check proves each step. There is no separate plan document.
6. **Get the yes.** Show the owner the one sentence, the checks in plain words, and what is left out. For slice 1 and for small follow-ups this is one line: "Plan's ready. Build it?" Set `Status: ready`, then `building` when you start.

## While building

- Work in the order the plan says. After each step, exercise the real behavior, then commit with a message that says why.
- When the build diverges from the plan, update *How it will be built* in the same commit.
- **Watch the size.** If it is growing, stop, ship what works, and park the rest. Tell the owner plainly; this is a win, not a failure.
- A bug fix starts with a test that fails. Never weaken a test to make it pass.
- When it is built and `npm run check` is green, load the `ship` skill.
