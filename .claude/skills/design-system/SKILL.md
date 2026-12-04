---
name: design-system
description: Give the app a look made on purpose, and keep every later change on it. Use for the design slice (usually slice 2 or 3, or when the owner says it looks generic), and before any change that styles a screen, adds a component, or touches app/globals.css.
---

# Design system

A design system is a small set of decisions (color, type, spacing, a few components) made once and applied everywhere, so the app looks like one thing made on purpose. Its whole value is that it is the only place those decisions live. When the owner wants the app warmer, that is a change to one file.

## The rule that holds from day one

Every color is a token in `app/globals.css`. Components use the semantic names (`bg-surface`, `text-fg-muted`, `border-border`, `bg-accent text-accent-fg`), never a hex value and never a Tailwind palette class like `bg-zinc-50`. `npm run check:tokens` enforces it. A color the system lacks is a change to the system first, then to the component.

Because components only know the semantic names, light and dark both work by construction. There is no per-component theme code.

## The design slice

Run this once there is a working screen worth dressing, and not before: asking about color before the owner has touched anything gets answers they will change.

**1. Intake.** One question at a time, in this order, stopping when you have enough:

- "Show me two or three apps or sites whose look you like. Screenshots or names." Their eye is better evidence than their adjectives.
- "Three words for how this should feel to the person using it." (Calm, sharp, serious, warm, fast.)
- "Is there a brand color it must use?" If it is for work, their company's palette may be a constraint or a thing to avoid.
- "Light, dark, or follow the device?" Default: follow the device.

Then say back what you heard in two sentences, and propose. Do not offer a menu of five palettes; propose one direction with your reason, and one alternative if you are torn. The look is theirs to decide, so this is a gate: show it on the live site and get a yes.

**2. Decide, in this order.**

- **Color.** A neutral scale for background, surface, text, and border. One accent for the action you most want taken. Status colors only if a screen needs them. Give each color a job; a color with no job is decoration.
- **Type.** One family for text; a second for headings only if it earns it. A named scale of five or six sizes. Body text at 16px or more; nothing under 13px. Lines of prose no wider than about 70 characters. A font loaded through `next/font` is fetched at build time: that works on Vercel, and may need its host allowed in the cloud environment for a build inside the session.
- **Space and shape.** One spacing scale (Tailwind's is fine). One corner radius, maybe two. One shadow, used rarely.
- **Motion.** Under 300ms, ease-out, on transform and opacity only. Nothing on dense screens the person uses daily. The global rule in `globals.css` already honors `prefers-reduced-motion`.

**3. Build the kit.** In `components/ui/`: Button, Field (label, input, and error together), Card, EmptyState. Add others only when a second screen needs the same thing. Each uses tokens only, has a visible focus state, and a pressed state. One icon set (`lucide-react`); no emoji as icons.

**4. Prove it.** Every text and background pair you compose meets WCAG AA contrast: 4.5 to 1 for body text, 3 to 1 for large text and for the edges of controls. Compute it; do not eyeball it. Check both themes. Run the `ui-standards` list on every screen you restyled.

**5. Write it down.** `docs/design.md`: the three words, each token and its job, the type scale, the kit and when to use each piece, the *Dates* line (skill `writing-style`), and what the system deliberately does not have. A page. This is what keeps slice 9 looking like slice 3.

**6. Ship it and show before and after** on the live site.

## After the design slice

Before styling anything: read `docs/design.md`, and name in the slice file which tokens and kit components the change uses. A new element is one of the kit's, or the slice says why it is new. Favicon, share image, and any logo come from the same tokens, so they stay in step.

When the owner asks for a change to the look, change the system (`globals.css`, then `docs/design.md`), not the one screen they were looking at.
