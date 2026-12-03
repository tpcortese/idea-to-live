# REVIEW.md

How changes are reviewed here. The reviewer agents read this; so can you.

## Passes, in this order

1. **Correctness.** Does the diff do what its slice file says, and nothing else? Trace the changed path end to end: page, route, library, query. Tests exercise the behavior, not a mock of it.
2. **Access and data** (in depth when the diff touches `app/api/**`, `lib/auth/**`, `lib/db.ts`, `db/migrations/**`, `proxy.ts`, environment variables, or anything that reads outside input). Every route is built with `withUser()` or declares itself public with a reason that holds. No server actions. Every query for a user's rows filters by that user's id. Values reach SQL as parameters. No secret in the diff, in a log line, or in code that reaches the browser.
3. **Interface** (when the diff changes what a person sees). Tokens only. The unhappy paths exist: loading, empty, error, signed out. Works at 390px and 1280px, by keyboard, in light and dark. Skill `ui-standards` has the list.
4. **Scope.** A change the slice does not justify is reported, even when it is good.

## Severity

Report only these. Anything else is a nit.

- **Critical**: one person's data reachable by another; a secret in the diff; data loss; a route that spends money with no limit.
- **High**: a private route not built with `withUser()`; a server action; SQL built by joining strings; a failing check; a migration edited after it was committed.
- **Medium**: a regression in a flow that worked; a screen with no error or empty state; an accessibility failure (contrast, keyboard, labels).
- **Low**: a correctness problem with a narrow, recoverable effect.

## Nits

At most three, one line each, labelled `nit:`. Never block on one.

## Do not report

- Style the linter already enforces.
- Problems in lines the diff did not touch. Add them to the parking lot in `docs/status.md`.
- "Consider adding tests" without naming the case that is untested.
- Performance worries without a measurement.
