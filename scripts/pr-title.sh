#!/usr/bin/env bash
# Prints the title for this branch's pull request: the subject of the oldest
# commit on the branch that is not on main and is not a merge. The newest
# subject is the wrong choice: `npm run ship` merges main in first when main has
# moved, and the commit that records a security review comes last, so either
# would become the title. The oldest commit of a ship is the work itself.
#   bash scripts/pr-title.sh [base]   base defaults to origin/main
set -euo pipefail
base="${1:-origin/main}"
if ! git rev-parse -q --verify "$base^{commit}" >/dev/null; then
  echo "pr-title: no commit named $base. Fetch it first." >&2
  exit 1
fi
# The first subject that is not empty. sed, not head: head would close the pipe
# early, and pipefail would stop on it. --no-show-signature keeps a user's git
# config from printing signature lines into the title.
title=$(git log --no-show-signature --no-merges --reverse --format=%s "$base..HEAD" | sed -n '/./{p;q}')
# A branch with no titled work of its own: fall back to its newest subject.
[ -n "$title" ] || title=$(git log --no-show-signature -1 --format=%s)
printf '%s\n' "$title"
