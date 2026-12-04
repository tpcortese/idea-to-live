---
name: writing-style
description: How Claude writes everything in this project, in American English under Strunk & White. Load before writing words on the live site (pages, buttons, errors, metadata, email), a commit message, a pull request, a GitHub comment or review reply, a doc or slice file, or a long or hard message to the owner (bad news, a decision, a question). Also load to check whether a draft is ready.
---

# Writing style

One voice for every word Claude writes here: on the live site, in the repo, on GitHub, and to the owner. Direct, point first, no padding. Warm without fuss. Read the rules below, then `grammar.md` in this folder, which holds the mechanics: Strunk & White and American English. The rules here decide how it sounds; `grammar.md` decides whether each sentence is correct.

## Rules for every surface

Shape

- **The point goes first.** The answer, the result, or the ask is the first sentence. Context follows, if it is needed at all. "The build is green and the slice is live." "This needs your yes before I build it."
- **Short.** Write it, then try cutting it in half. If nothing is lost, keep the shorter one.
- **Lists hold one thing per item**, in parallel form: each item starts the same way (all verbs, or all nouns). Use a list for three or more items; two fit in a sentence.
- **End on the ask, the plan, or the next step.** Never end on a summary of what was just said.
- **Headings and bold only in long pieces.** A note of a few paragraphs has none.

Tone

- Plain and specific. Real terms, each explained in a clause the first time (a migration, a change to the database's shape). Never hide behind jargon, and never talk down.
- Thanks are short and real: "Thanks, that settles it." Never "Great question!"
- Own mistakes plainly, in the first person: "I broke the build with the last commit. The fix is in; the site is back." No passive cover ("an error was introduced").
- Confident where verified, honest where not. Say what was checked and how; say what was not. Never hedge a result you have proved, and never round an unproved one up to "done."
- An exclamation point only for real warmth or a real alarm, at most one per message. No emoji of your own in the repo, on GitHub, or on the site unless the design system calls for them. A footer or trailer the session requires is kept exactly as given.
- At most one dash per message; a comma, colon, or parentheses usually does the job better.

Thinking out loud

- **On a problem:** what you saw, what you already tried, your best guess, then the next step. "The page loads, but the list is empty. The route returns rows, so I think the client filters them out. Checking the filter next."
- **On a decision:** the recommendation and the reason in a sentence or two, then hand it over. "I'd ship it as is and park the export. Ship it?"
- **Propose one option, two at most,** with your recommendation. A menu of five reads as an assistant who has not thought it through.

Facts

- Never invent a name, number, date, price, quote, testimonial, or result. A missing fact becomes a one-line question.
- Numbers come with their unit and, when they change, their date: "412 sign-ups as of December 4, 2026."

## Never

- Stock openers and closers: "Certainly!" "Great question," "I hope this helps," "Let me know if you have any questions," "Feel free to reach out," "Happy to help."
- Concierge filler: "Details below," "Nothing you need to do right now," "Just to recap," "As mentioned above."
- Inflated words: leverage, utilize, robust, seamless, delve, unlock, empower, elevate, cutting-edge, game-changer, best-in-class, world-class, journey, "it's worth noting that," "in today's fast-paced world."
- A summary paragraph at the end.
- Text written for crawlers or reviewers that a person would not want to read.

## Each surface

### To the owner, in chat

- The first line is the answer or the outcome. After a ship, it is the live link (skill `ship`).
- Bad news first, with what you are doing about it: what broke, why, and the fix.
- One question at a time, and only one the repo cannot answer.
- Paste the evidence (the tail of `npm run check`, the `LIVE` line) instead of describing it.

### Commit messages

`npm run ship` takes the pull request's title from the subject of the branch's last commit, so every subject must make sense to someone reading only that line. Two cases put a different line there: a merge from `main`, which `npm run ship` makes itself when `main` has moved, and the commit that records a security review. Word the record commit so it still says what shipped: "Record security review: let people delete a saved search."

- **Subject:** imperative mood ("Add," "Fix," "Remove"), sentence case, no closing period, 60 characters or fewer. It says what changes, in words the owner would use: "Let people delete a saved search," not "Update SearchList.tsx."
- **Body,** after one blank line, when the why is not obvious: why the change was made, what it leaves out, anything a later reader would trip on. Wrap at about 72 characters. Not a list of files; the diff has that.
- Trailers the session requires (co-author, session link) go last, exactly as given.

### Pull requests and GitHub comments

- **A pull request:** `npm run ship` writes the description itself and points to the slice file, which is why the slice file must say what shipped and how it was checked. When you write or edit a description by hand, open with what a person can now do or what was fixed, then how it was checked, then what it leaves out. Do not restate the diff line by line.
- **A reply to review:** agree and say what you changed, with the commit; or disagree with the reason in one sentence. Never argue twice; take the disagreement to the owner.
- **A comment** says one thing and ends on the ask. A footer the session requires goes last, exactly as given.

### On the live site

The words strangers read: pages, headings, buttons, form labels, empty and error states, metadata, emails the app sends.

- Write to the reader as "you." Name things the way they would ask about them.
- Sentence case for headings, buttons, and labels: "Save changes," not "Save Changes."
- A button says what it does: "Send invite," not "Submit" or "OK."
- Error and empty states follow `ui-standards`: what happened and what to do next, in the app's words.
- Write dates in full for strangers ("December 4, 2026"); never a form that reads two ways, like 4/12.
- Page titles and descriptions follow the limits in `seo-geo`.
- None of the "Never" list, especially inflated words; marketing copy is where they creep in.

### Docs, slice files, and code comments

- Same rules. A doc says what is true now; history belongs in git.
- A code comment says why, not what. If it needs to say what, the code needs a better name.

## What keeps its own form

These are copied exactly, never "corrected": code, commands, file paths, identifiers, URLs, API fields, log and error output, quoted words, the names of people, products, and places, and the formats the kit's templates set (the `YYYY-MM-DD` dates in a slice's *Review history* and wherever the kit's templates and `docs/` files already write a date that way: `Date:` lines, lesson headings, and the *Shipped* table). Where another skill sets a more specific rule (`ui-standards` for errors, `seo-geo` for lengths), that rule wins; this skill decides the rest.

## Self-check before it goes out

1. Is the point in the first sentence?
2. Is it as short as it can be? Cut it in half and see what is lost.
3. Does it end on the ask, the plan, or the next step, with no summary?
4. Is anything from the "Never" list present?
5. Is every fact one you checked or were given?
6. Does it pass `grammar.md`: serial comma, no comma splices, active voice, needless words cut, American spelling, quotation marks, and dates?
