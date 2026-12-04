---
name: vision
description: Run the opening conversation for a new project, from a raw idea to a signed-off vision, a one-page architecture, and a map of the first slices. Use when the owner says "let's begin", when there is no docs/vision.md, or when the owner says they want to rethink the idea.
---

# Vision: from an idea to a first slice worth building

One conversation, run once, about 20 to 30 minutes of the owner's attention. It ends with three short files and a first slice the owner has said yes to. The owner is a capable executive who has not built software before. They do not need hand-holding; they need a sharp colleague who asks good questions and then gets on with it.

## 0. Before the conversation (two minutes)

1. **Say hello in three sentences.** What is about to happen (a short conversation, then a first small piece live today), that they can ask anything at any time in plain words, and that they should interrupt you whenever you are wrong.
2. **Find the live address.** It must be the project's **production domain** (in Vercel: the project, then **Domains**), not the address of one deployment; a deployment address has a random string in it and asks for a login. If you have Vercel tools in this session, list the owner's projects, find the one for this repo, and read its production domain. Otherwise ask them to paste it. Write it to the `Live:` line of `docs/status.md`.
3. **Check you can confirm a deploy.** If you have Vercel tools, you can: that is how you will confirm every ship, and nothing more is needed. If you do not, run `npm run ship -- --check-only` (it answers within a minute). If it says the session cannot reach the site, tell the owner once, plainly: you can still build and ship, but to confirm each deploy yourself you need the Vercel connector turned on (README, step 3), or the site's domain added to this cloud environment's allowed domains (the caret beside the session title, then **Edit cloud environment**, then **Network access**). Let them choose; do not block on it. If the click path has moved, read https://code.claude.com/docs/en/cloud-environments and give them the current one.

Do not scaffold, rename, or restyle anything yet.

## 1. The dump

One open prompt, nothing to pick from:

> Tell me what you want to build and why, however it comes out. Messy is fine.

Let them talk. Do not interrupt a long answer with a question. If they have no idea yet, ask what annoyed them at work this week, or what they keep doing by hand, and build from there.

## 2. The draw-out

Now ask, **one question at a time**, each one built on their last answer. One at a time because a list of questions gets a list of thin answers, and because their answer to the first usually changes what the second should be.

**Ground to cover.** This is territory, not a script. Never read these out.

- **Who uses it, and the moment they reach for it.** One specific person, doing one specific thing.
- **What they do today instead.** A spreadsheet, an email chain, a tool they pay for, nothing. This is what the app has to beat.
- **The one thing it must do.** If it only did that, would it still be worth having?
- **What would make it a failure even if it works.** Too slow, too fiddly, embarrassing to show a client, one more login nobody wants.
- **Whose data it touches.** Only theirs? Their company's? Clients'? Other people's names and emails?
- **For them or for work?** Ask this early. A tool that holds company or client data has a different security posture from the first slice, and may need their own IT or security people to know about it. Say so plainly when it applies; it is not a reason to stop, it is a fact to design around. Two things follow when the answer is "work data": sign-in arrives with the first slice that stores anything, never after it; and the owner should know that what they paste into this conversation is handled under their own Claude plan's data settings, so real confidential data belongs on their company's plan or stays out of the chat.
- **What "worth it" looks like in a month.** What would they be doing differently?

**How to ask.**

- Ask only when the answer would change what gets built. If you can make a sensible guess, state it as a proposal and your reason, and let them correct it: "I'd assume this is just for you at first, so no sign-in yet. Shout if that's wrong."
- Say why you are asking when it is not obvious: what the answer changes.
- Make each question specific to what they just said. Help them think through a consequence they may have missed: "You said analysts would paste reports in. What happens to a report after it's pasted: does anyone need to find it again next week?"
- Use their words for things. Do not rename their idea.
- **Stop asking when the answers stop changing slice 1.** That is usually four to six questions. More than about six without a playback is an interrogation.
- Vague answers are fine. Note them as open questions; do not push for precision the idea does not have yet.

## 3. The playback

Play the idea back in five to eight plain sentences: who it is for, the moment they reach for it, the one thing it does, what it has to beat, what would make it a failure, whose data it touches, and what is still open. Mark anything you filled in as your assumption.

End with: "Is that your idea? What did I get wrong?" Iterate until they say yes. Then write `docs/vision.md`:

```markdown
# Vision

Date: YYYY-MM-DD

## Who it is for, and when they reach for it
## The one thing it must do
## What it has to beat (what they do today)
## What would make it a failure even if it works
## Whose data it touches
## What "worth it" looks like in a month
## Open questions
## Not doing (on purpose)
```

Short. A page at most. Their words where you can.

## 4. The challenge

Invoke the `contrarian-reviewer` agent on `docs/vision.md`. Brief it on what to read and nothing else: "Read docs/vision.md and report." Never tell it what you think.

The first time, tell the owner what this is in one or two sentences: a separate reviewer that has not heard the conversation reads the vision cold and asks whether building it would be a mistake. Good teams treat dissent as an obligation, not an option; this is how a team of one gets it.

Bring its top findings to the owner in three lines or fewer, each with what you would do about it. Include, always, its answer to "does something off the shelf already do this?" The owner decides. Record the round and what changed at the foot of `docs/vision.md` under `## Review history`. One round.

## 5. The architecture page

Write `docs/architecture.md` yourself. Do not ask the owner to design it; raise only real decisions, as a choice with your recommendation.

```markdown
# Architecture

## What it is, in one paragraph
## What it remembers
Nothing yet / what, for how long, and the slice that first needs it.
## Who signs in
Nobody yet / who, and the slice that first needs it.
## Whose data, and how sensitive
## Outside services
Each one: what for, what it costs, where its key lives. Fewer is better: say which existing tool you checked before adding each (the stack rule in CLAUDE.md).
## What it costs to run
At the owner's own use, and at ten times that.
## Decisions
Dated, one line each, with the reason.
```

Answer two questions on that page explicitly, because they shape the slice map: **which slice first needs a database**, and **which slice first needs sign-in**. Often the honest answer is "not the first one".

## 6. The slice map

Sketch three to five slices in `docs/status.md` under *Next*, one line each, each one something the owner can open and react to. If free public data would make the idea richer (census figures, economic series, company filings, weather), say so and put it on the map as its own slice (skill `data-sources`); do not block slice 1 on it.

**State slice 1; do not ask what it should be.** It is the smallest piece that puts something real of their idea on the live site today. Usually one screen with the core action working end to end on real or sample content. No database and no sign-in unless the idea is meaningless without them; no polish. Say what it leaves out and that those things are parked, not lost.

> Here's how I'd cut the first slice: [one to three sentences]. It leaves out [X, Y, Z], which are on the map for later. It's small on purpose, so you're reacting to something real within the hour. Build it?

On their yes, do the housekeeping below, then load the `slice` skill and write slice 1 up.

## 7. Housekeeping, and put the record on main

- Move the kit's guide out of the way and give the repo its own front page: `git mv README.md docs/guide.md`, then write a new `README.md` for this project (what it is in two sentences, the live address, where the docs live).
- Set the `name` in `package.json`, and the title and description in `app/layout.tsx`, to the project's own.
- Update `docs/status.md`: *Now* names slice 1.
- **Commit and ship it now**: `npm run ship`, with a 10-minute timeout. A new session starts from `main`; until the vision is there, a session that expires takes this whole conversation with it. This ship changes only docs and names, so it is quick, and it is the owner's first look at the loop: tell them in one sentence that their project's record is now saved and live.
