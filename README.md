# Idea to live

This is a starting point for building a full-function web app with Claude Code, one iterative slice at a time. This harness is designed to take a solo developer from idea to well-crafted web app, starting with a Socratic agent to draw out and refine your idea and building to an agent-team that helps you execute on the work.

The method is anchored on iterative builds in small slices, with a simple three-agent team building alongside you. The key agent is the contrarian review agent, there to challenge components of the idea, the code, and the implementation to ensure you create something rock solid.

Claude also loads skills that hold you to best practices for design, findability, a database, sign-in, and public data.

You need no terminal and no code. Real software is designed, built, and deployed.

## What you need

- A computer for the first sitting. Plan on an hour or so. After that, your phone works for check-ins.
- A paid Claude plan. Claude Code's cloud sessions are included in Pro and above. Each slice runs a builder and two or three reviewers.
- A free GitHub account, where your project is stored.
- A Vercel account, which puts your app on the internet. The free Hobby plan is for personal, non-commercial projects. If this is for commercial use, use Pro.

## Setup, about 20 minutes

### 1. Make your own copy of this repo

1. Sign in to [github.com](https://github.com) (or sign up for free).
2. At the top of this page, click **Use this template**, then **Create a new repository**.
3. Name it after your idea, in lowercase with dashes. Choose **Private**. Keep it under your personal account, not a company organization, unless you are on Vercel Pro.
4. Click **Create repository**.

### 2. Put it on the internet

1. Go to [vercel.com](https://vercel.com) and sign up with **Continue with GitHub**.
2. Open [vercel.com/new](https://vercel.com/new). Find your new repository in the list and click **Import**. If it isn't listed, follow Vercel's prompt to give it access to that repository.
3. Change nothing. Click **Deploy** and wait about a minute.
4. Open the address Vercel gives you (it ends in `.vercel.app`). You should see a page that says "Your app starts here." That is your app, live. Keep the address handy.

From now on, everything merged into the main branch goes live by itself.

### 3. Connect Claude

1. Go to [claude.ai/code](https://claude.ai/code). (The Claude desktop app's **Code** tab works too, as long as you choose **Cloud**, not **Local**, for where the session runs. This kit is built for cloud sessions: Claude works on a computer in the cloud, not on yours.)
2. When it asks, connect GitHub and approve.
3. Because your repo is private, install the Claude GitHub App on it: [github.com/apps/claude/installations/new](https://github.com/apps/claude/installations/new). Choose your account and select your new repository.
4. At [claude.ai/customize/connectors](https://claude.ai/customize/connectors), connect **Vercel**. This is how Claude confirms that each change reached the live site, and how it puts the previous version back if a change ever breaks the live site. Connect **Neon** later, when your app needs a database.

### 4. Begin

1. On the new session screen, pick your repository in the selector under the message box.
2. Set the permission mode to **Auto**. Claude then does routine steps without asking each time. The instructions in this repo still make it stop for your yes at every decision that matters, and a few guardrails pause it outright before anything destructive.
3. Type this and send it:

> Let's begin.

## What happens next

**The first 30 minutes are a conversation.** Claude asks what you want to build and why, then asks follow-up questions one at a time. It plays your idea back until you say "that's it." A separate reviewer, one that has not heard the conversation, then reads the idea cold and tries to talk you out of it. You decide what to do with what it says.

**Then Claude proposes the first slice:** the smallest piece of your idea you can open and react to. It is usually one screen, with no sign-in and no database. You say yes to what it will do. Claude writes a plan for how to build it, a reviewer reads the plan, Claude builds it, a second reviewer checks the result, and it goes live. Claude sends you the link.

**Then you react, and that reaction is the next slice.** There is no finish line. The app grows a slice at a time for as long as you keep coming back.

## Your job

- **Say what you think, plainly.** "That button confused me." "Make it feel more serious." "I expected it to remember what I typed." Vague is fine.
- **Decide at the gates.** Claude stops for your yes on four things: the idea, each slice before it is built, how the app looks, and anything that costs money, deletes data, or is hard to undo. Everything else it just does.
- **Open the link on your phone or computer** every time a slice ships. What you notice in the first ten seconds is the most valuable feedback there is.
- **Let slices be small.** Claude will say "let's park that" a lot. Parked ideas are written down and never lost. Small components get you live faster, help you learn, and are easier to quality control.
- **Ask anything.** "What does that mean?" "Why did you do it that way?" "Is that safe?" You are learning the craft as well as getting the app.

## Useful things to say

| When | Say |
|---|---|
| Coming back after a break | "Where are we?" |
| You want more | "Next slice." or just describe what you want |
| Something looks wrong | "This looks wrong:" and paste a screenshot |
| You have a big idea mid-slice | Say it. Claude parks it and keeps the slice small. |
| It looks generic | "Let's do the design slice." |
| You want real numbers in it | "Can we pull in data on [incomes by county, a company's filings, ...]?" |
| Before sending the link to people who matter | "Get this ready to share." |
| Stepping away | Say nothing. The session keeps working and keeps its notes in the repo. |

You can start a fresh session on the same repo at any time. Claude reads its own notes and picks up where it left off.

## How this works under the hood

This repo is a small working app plus a harness: the instructions, reviewers, and guardrails Claude works inside. It is all plain text and worth a look once you have shipped a slice or two.

| Where | What it is |
|---|---|
| `CLAUDE.md` | The one page Claude reads at the start of every session |
| `docs/how-we-work.md` | The full workflow, kept short |
| `docs/` | Your project's record: the vision, the architecture, every slice, and what's next |
| `.claude/skills/` | Playbooks Claude loads when a job calls for one: the opening conversation, slices, shipping, the design system, UI standards, findability, how Claude writes, a database, accounts, and public data |
| `.claude/agents/` | The three reviewers: a contrarian, a verifier, and a security reviewer. Each works in a fresh context, so it sees the work and not the author's reasoning. |
| `.claude/hooks/` | Hard stops and pauses: no secrets in files, no destructive commands, and your approval before a change that deletes data |
| `REVIEW.md` | What the reviewers look for, and what counts as serious |
| `npm run check` | One command that must pass before Claude may say "done" |

The stack is deliberately small: Next.js on Vercel, from GitHub. When your app needs to remember things, Claude adds a Neon Postgres database. When it needs to know who someone is, Claude adds sign-in with Neon Auth. Each arrives as its own slice only when a slice needs it.

It will grow as you do, slowly. Cloudflare is the next tool I'd add for what Vercel and Neon don't cover, and Resend is the one for sending email. The rule Claude follows is the one I'd give any team: use what you already have for everything it offers before adding something new. Every tool is another account, another bill, and another thing to look after. If you want to add one, say so; Claude will tell you what the current stack already does for that job, and then it's your call.

## If something is stuck

- **Claude says it can't confirm your live site.** The Vercel connector isn't connected (step 3.4).
- **A change broke the live site.** Say "roll it back." Claude puts the previous version live again in seconds, then works out what went wrong. You can do it yourself too: in Vercel, open your project, **Deployments**, pick the last good one, **Instant Rollback**.
- **Your repository doesn't appear in Claude.** The Claude GitHub App isn't installed on it yet (step 3.3).
- **A session went quiet or expired.** Start a new one on the same repo, and say "Where are we?" Claude saves its work to GitHub as it goes and checks for anything unfinished when it starts.
- **You want to change the idea.** Say "I want to rethink the idea." Earlier is cheaper than later.
- **Anything else.** Ask Claude. Describe what you see.

## A note on sensitive data

This setup is right for personal tools, prototypes, and things you would be comfortable showing a colleague. If your idea involves your company's confidential data, client data, or other people's personal information, tell Claude at the start. It will design around that, put sign-in in front of the data from the first slice that stores any of it, run a security review on every slice that touches it, and tell you plainly when something needs your own IT or security team before it goes further.

Know two things before real company data goes anywhere near this. What you type or paste into Claude is handled under your own Claude plan's data and privacy settings, so check them, or use your company's Claude plan if it has one. And Vercel's free plan is for personal projects; a company tool belongs on Pro.

Now go build something.
