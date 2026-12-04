# REVIEW.md

How changes are reviewed here. The reviewer agents read this; so can you.

## Passes, in this order

Passes 1 to 4 read the change against something: the slice, the threat list, the standards. Pass 5 reads it against nothing but itself, and is the one that finds what the author could not see.

1. **Correctness.** Does the diff do what its slice file says, and nothing else? Trace the changed path end to end: page, route, library, query. Tests exercise the behavior, not a mock of it.
2. **Access and data** (in depth when the diff touches `app/api/**`, `lib/auth/**`, `lib/db.ts`, `db/migrations/**`, `proxy.ts`, environment variables, or anything that reads outside input). Every route is built with `withUser()` or declares itself public with a reason that holds. No server actions. Every query for a user's rows filters by that user's id. Values reach SQL as parameters. No secret in the diff, in a log line, or in code that reaches the browser.
3. **Interface** (when the diff changes what a person sees). Tokens only. The unhappy paths exist: loading, empty, error, signed out. Works at 390px and 1280px, by keyboard, in light and dark. Skill `ui-standards` has the list. The words follow skill `writing-style`.
4. **Scope.** A change the slice does not justify is reported, even when it is good.
5. **Break it.** Read the diff cold and ask one thing: is this code correct on its own terms? Green checks prove the cases the author thought of. Look for the ones they did not, and where you can, run them. The lens:
   - **A failure path that never ran.** Every error branch, timeout, fallback, and exit code in the diff: has anything made it fire? An untested failure branch is the likeliest place for a bug, because it only runs when something else has already gone wrong.
   - **A rule over a class, tested on examples.** A pattern, validator, filter, or guard claims something about every input of a kind. Its tests show a few the author chose. Write three the author did not (odd spacing, quoting, order, case, an empty value, a huge one) and run them.
   - **An exemption wider than its reason.** A skip, an allowlist, a "public" label, a default: does it cover only the case it was written for, or everything that happens to share a prefix, a folder, or a name?
   - **Two readers of one input.** When two pieces of code parse the same flag, field, path, or date, feed both the same awkward value. They must agree.
   - **Evidence not tied to its subject.** A check that passes because a record, a flag, or a line exists: could an old, unrelated, or copied one satisfy it?
   - **A limit that fails open.** A cap, a quota, or a permission that is read before the action and enforced after it, or that computes to "allowed" when a value is missing.
   - **A template nobody built.** Code meant to be copied or generated: has it been built and run in the shape the instructions tell people to use it?
   - **A test that asserts what the code does.** A test written from the implementation passes on the bug. Read each new test against the slice, not against the code.
   - **An instruction nobody followed.** A changed skill, template, or step that tells someone to write or run something: do exactly what it says, once, in a scratch copy, and see whether the repo's own checks accept the result.

   Probing is done by handing a guard input and reading its answer, never by doing the thing it guards against, and never against the live site. The verifier's instructions have the rules.

## Severity

Report only these. Anything else is a nit.

- **Critical**: one person's data reachable by another; a secret in the diff; data loss; a route that spends money with no limit.
- **High**: a private route not built with `withUser()`; a server action; SQL built by joining strings; a failing check; a migration edited after it was committed.
- **Medium**: a regression in a flow that worked; a screen with no error or empty state; an accessibility failure (contrast, keyboard, labels).
- **Low**: a correctness problem with a narrow, recoverable effect.

## Nits

At most three, one line each, labeled `nit:`. Never block on one.

## Do not report

- Style the linter already enforces.
- Problems in lines the diff did not touch. Add them to the parking lot in `docs/status.md`.
- "Consider adding tests" without naming the case that is untested.
- Performance worries without a measurement.
