---
name: ui-standards
description: The standards every screen keeps, whatever it looks like. Load when writing a slice that shows anything to a person (the standards become its checks), while building any page, form, or component, and when reviewing one.
---

# UI standards

The design system decides how the app looks. This list decides whether it works. Each item is here because leaving it out is how a demo that impressed its builder disappoints its first real user.

## Every flow covers the unhappy path

A screen that shows only the happy path is half built. For each screen, decide what a person sees when:

- it is **loading** (and it stays readable if loading takes five seconds);
- there is **nothing yet** (an empty state that says what goes here and how to add the first one);
- something **failed** (what happened, in the app's words, and what they can do next);
- they are **signed out**, or their session **expired** mid-form (their typing is not lost);
- the data is **awkward**: a very long name, an unbroken 60-character email, one item, five hundred items, a missing field, non-Latin text.

Before calling a screen done, feed it the awkward data on purpose and look. Fix what breaks: truncate with a full value on hover or tap, wrap, or cap and paginate.

## Errors speak the app's language

A person never sees a stack trace, an error code alone, or "Something went wrong." They see what happened and what to do: "That file is larger than 10 MB. Try a smaller one." Write the sentence for the person, not the developer, under the `writing-style` skill. The technical detail goes to the server log, with ids and counts and never the person's own words.

## Built from real elements

- A button is a `<button>`. A link is an `<a>`. A heading is a heading, in order, one `h1` per page.
- Every input has a visible `<label>`. Placeholder text is a hint, never the label.
- Every interactive element has an accessible name, works by keyboard alone, and shows a visible focus ring. After an action, focus lands somewhere sensible.
- Color never carries meaning alone. An error has an icon or words as well as red.
- Images that inform have alt text; decoration has `alt=""`.
- Text contrast meets WCAG AA (4.5 to 1; 3 to 1 for large text and control edges), in both themes.

## Works on a phone, properly

Most first looks at the live link happen on a phone. Check every screen at 390px wide and at 1280px, in light and dark.

- No horizontal scroll at 320px. Readable at 200% zoom. Never disable zoom.
- Tap targets are at least 44 by 44 pixels with space between them.
- Inputs use 16px text or larger; smaller makes iOS zoom the page on focus and not zoom back.
- Hover styles sit inside `@media (hover: hover) and (pointer: fine)`, so they do not stick after a tap. Every tappable thing has an `:active` pressed state instead.
- Full-height layouts use `100dvh` (an app shell) or `100svh` (a first screen), not `100vh`, which is taller than the visible screen on a phone.
- Content clears the notch and the home bar: `viewport-fit=cover` with `env(safe-area-inset-*)` padding on pinned bars.
- Inputs ask for the right keyboard: `type="email"`, `inputmode="numeric"`, and so on.
- **Look before you ship.** `npm run screens -- /path` screenshots the built app at phone and laptop width into `.screens/`; open the PNGs and look. It catches overflow, cut-off text, and missing states. It does not catch what only a real phone shows (sticky hover, the keyboard covering a field, the notch), and it shows the light theme only. Say which of those you could not verify and ask the owner to check on their own phone; that is what the live link is for.

## Words

- Sentence case everywhere. Second person. Plain verbs on buttons: "Save report," not "Submit."
- No sentence built by gluing variables together; dates, numbers, and "3 minutes ago" go through `Intl`. Dates use the app's format: the *Dates* line in `docs/design.md`, or the default in the `writing-style` skill's `grammar.md` until the owner picks one.
- The same thing has the same name on every screen.

## Not here

How it looks (color, type, spacing, motion) is the `design-system` skill. How a stranger finds it is `seo-geo`.

---

The phone and awkward-data items draw on Emil Kowalski's design engineering skills (github.com/emilkowalski/skill, MIT), restated for this repo.
