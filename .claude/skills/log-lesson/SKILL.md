---
name: log-lesson
description: Record a mistake worth not repeating in docs/lessons.md and turn it into a guard. Use after something shipped broken, a reviewer caught the same kind of problem twice, the owner had to correct the same thing twice, or you made the same mistake twice.
---

# Log a lesson

1. Append to `docs/lessons.md` (never edit old entries):

```markdown
## YYYY-MM-DD: <one-line title>
- **What happened:** the facts and who noticed.
- **Why:** the root cause, not the trigger.
- **Guard added:** the cheapest thing that makes a repeat impossible or loud. Link it.
```

2. **Add the guard, cheapest first:** a test; a rule in one of the `scripts/check-*.mjs` files; a line in a hook; a pass in `REVIEW.md`; a rule in a skill; and only if nothing mechanical can catch it, one line under "Things Claude gets wrong here" in `CLAUDE.md`. Advice can be forgotten. A check cannot.
3. **Prove the guard.** Break the thing once on purpose and watch the guard go red, then confirm the fixed code is green. A guard that has never failed has never been tested.
4. Tell the owner in one sentence what went wrong and what now prevents it. No reassurance; the mechanism is the reassurance.
