---
name: slice
description: Turn the next thing to build into a slice file that is ready to build, with a plan a reviewer has read and the owner's yes. Use when the owner names the next thing they want, reports something that confused them on the live site, or says "next slice"; and at the end of the vision skill for slice 1.
---

# Slice: from an ask to something ready to build

A slice is the smallest piece the owner can open on the live site and react to. This skill writes its one file, `docs/slices/NN-short-name.md`, from the template in `docs/slices/README.md`. The file has two parts: **the ask**, which is the owner's and freezes at their yes, and **the plan**, which is yours and stays true to the code.

The owner approves what gets built. They are not an engineer and cannot judge how. So the plan is read by a reviewer instead, before any code is written. That reviewer stands in for the engineer this project does not have.

## Steps

1. **Size the ask.** Answer the four questions under *Size* in the template, in the file, before anything else:
   - One slice or several? If it cannot be shown to a person in one sitting, split it and say how.
   - Does it touch data, accounts, keys, money, or outside input? If yes, the `security-reviewer` reads the plan before the build and the diff after it.
   - What must the owner decide first? Ask that now, one question, as a choice with your recommendation.
   - What is missing from the ask? Never fill a gap silently; state your assumption so they can correct it.
2. **Check whether it needs something new.**
   - Needs to remember something across visits or between people → this is the database slice. Load `add-database`. Tell the owner in a sentence why now.
   - Needs to know who someone is → this is the accounts slice. Load `add-accounts`.
   - First real look and feel, or the owner says it looks generic → this is the design slice. Load `design-system`.
   - Needs real numbers from outside (population, prices, filings, weather) → load `data-sources`.
   - Needs a service the project does not use yet → the stack rule in `CLAUDE.md`: check what the tools already here offer, and write the reason in the slice before adding one.
   - Each of these is its own slice. Never fold one silently into a feature.
3. **Write the ask.** One sentence for what a person can do. A handful of checks that prove it, specific enough to run, including the unhappy paths that matter. What it leaves out, and add those to the parking lot in `docs/status.md`. Load `ui-standards` when the slice shows anything to a person, and `seo-geo` when it adds a page a stranger could land on; their requirements go in as checks, not as an afterthought.
4. **Write the plan, in plan mode.** Enter plan mode, so you read before you edit. Read the code the slice touches, then write *How it will be built*: the files, the order, and which check proves each step. Write it so a session with no conversation behind it could build from it. There is no separate plan document.
5. **One contrarian read, of the ask and the plan together.** Invoke `contrarian-reviewer`: "Read docs/slices/NN-name.md and report." Take what is right. Say why for what is not. Record the verdict and what changed under *Review history*. One round. If you still disagree, put it to the owner in one sentence.
6. **On a risky slice, one security read of the plan.** If *Size* said yes to data, accounts, keys, money, or outside input, invoke `security-reviewer` on the slice file before building: "Read the plan in docs/slices/NN-name.md and report what would make it unsafe to build as written." A bad plan is cheapest to fix here. Record it.
7. **Get the yes.** Show the owner the one sentence, the checks in plain words, what is left out, and anything a reviewer raised that is theirs to decide. For slice 1 and for small follow-ups this is one line: "Plan's ready. Build it?" Set `Status: ready`, then `building` when you start.

## While building

- Work in the order the plan says. After each step, exercise the real behavior, then commit with a message that says why. Push the branch as you go, so the work is never only in this session.
- When the build diverges from the plan, update *How it will be built* in the same commit. The ask does not change without the owner.
- **Watch the size.** If it is growing, stop, ship what works, and park the rest. Tell the owner plainly; this is a win, not a failure.
- A bug fix starts with a test that fails. Never weaken a test to make it pass.
- When it is built and `npm run check` is green, load the `ship` skill.

## If the project outgrows one file

This shape fits one owner. If a second person joins, or the app has real users and the owner wants a sign-off on the plan separate from the ask, split the plan into `docs/slices/NN-short-name.plan.md` and give it its own status line. Nothing else changes.
