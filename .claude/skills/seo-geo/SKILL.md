---
name: seo-geo
description: Make public pages findable by search engines and by AI assistants. Load only when a slice adds or changes a page a stranger could land on (a landing page, a public profile, published content), and for the share-ready pass before the owner sends the link around. Does not apply to anything behind sign-in or to an internal tool.
---

# Findable: search engines and AI assistants

First question: **should this page be found at all?** An internal tool, a page behind sign-in, a preview, anything holding someone's data: no. Mark it `robots: { index: false }` in its metadata and stop reading. Findability never overrides privacy.

For a page that should be found, two readers matter now: a search crawler, and an AI assistant fetching the page to answer someone's question. Both read the HTML the server sends. Neither runs your JavaScript reliably, and neither sees what is only in an image.

## Per page (these go into the slice's checks)

- A specific `title` (under 60 characters) and `description` (under 160) through Next's `metadata`. Not the app's name on every page.
- One `h1` that says what the page is. Headings in order.
- **The facts are in server-rendered text.** What it is, who it is for, what it costs, how to start: as sentences in the HTML, not only in an image, a carousel, or something loaded after the page. View the page source to check, or `curl` it.
- A canonical URL.
- A share image and Open Graph tags, so the link looks intentional when pasted into a message. Built from the design tokens.
- Alt text on images that inform.
- The words follow the `writing-style` skill: plain, specific, American English.

## Site-wide (the share-ready pass)

- `app/sitemap.ts` listing the public pages, and only those.
- `app/robots.ts` that allows the public pages and disallows everything else that should stay out (`/api`, signed-in areas, previews).
- `public/llms.txt`: a short plain-text page saying what the site is and linking its key public pages. A few lines.
- Structured data (JSON-LD) only where a real type fits: `Organization`, `Product`, `Article`, `FAQPage`. Never markup for content that is not on the page.
- The production domain is the one in every canonical URL and in the sitemap.

## For AI assistants in particular

- Answer the obvious questions in plain sentences near the top: what is this, who is it for, how does it work.
- Name things the way a person would ask about them.
- State facts once, consistently. An assistant that finds two prices quotes the wrong one.
- Date anything that changes.

## Never

- Invent a fact, a number, a testimonial, or a review to fill a page. If a fact is missing, ask the owner.
- Write text for crawlers that people cannot see.
- Put a page that holds anyone's data in the sitemap.

## The share-ready pass

Before the owner sends the link to people who matter, run in this order: the full `security-reviewer` pass; this skill's site-wide list; the `ui-standards` list on every public screen; then open the link in a private window, on a phone, as a stranger, and read the first screen cold. Report what a stranger would not understand.
