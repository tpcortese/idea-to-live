#!/usr/bin/env bash
# Called by ship.sh after it has fetched origin/main. Exit 0: nothing sensitive
# changed, or a security review of the committed diff is on record. Exit 1: not.
#
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

# A slice that touches data, accounts or keys ships with a security review on
# record: a line this branch added under a slice's "Review history", of the form
#   YYYY-MM-DD · security-reviewer (diff) @ <commit> · <verdict> · ...
# naming a commit of this branch, with no sensitive file changed after it.
SENSITIVE='^(app/api/|lib/auth/|lib/db\.ts$|db/migrations/|proxy\.ts$|scripts/migrate\.mjs$)'
sensitive=$(git diff --name-only origin/main...HEAD | grep -E "$SENSITIVE" || true)
if [ -n "$sensitive" ]; then
  cleared=""
  while read -r sha; do
    [ -n "$sha" ] || continue
    full=$(git rev-parse --verify -q "$sha^{commit}" 2>/dev/null) || continue
    git merge-base --is-ancestor "$full" HEAD 2>/dev/null || continue
    git merge-base --is-ancestor "$full" origin/main 2>/dev/null && continue
    [ -z "$(git diff --name-only "$full" HEAD | grep -E "$SENSITIVE" || true)" ] && cleared="$sha"
  done < <(git diff origin/main...HEAD -- docs/slices \
            | grep -E '^\+[0-9]{4}-[0-9]{2}-[0-9]{2} .*security-reviewer \(diff\) @ [0-9a-f]{7,40}' \
            | sed -E 's/.*security-reviewer \(diff\) @ ([0-9a-f]{7,40}).*/\1/')
  if [ -z "$cleared" ]; then
    echo "ship: this change touches code that guards data or access:" >&2
    echo "$sensitive" | sed 's/^/  /' >&2
    echo "ship: run the security-reviewer agent on the committed diff, then add its verdict to the slice's Review history as:" >&2
    echo "ship:   $(date +%F) · security-reviewer (diff) @ $(git rev-parse --short HEAD) · <verdict> · <what was fixed>" >&2
    echo "ship: the commit must be the one it read. A later change to those files needs a new read." >&2
    exit 1
  fi
fi
exit 0

