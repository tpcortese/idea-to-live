#!/usr/bin/env bash
# Called by ship.sh after it has fetched and merged origin/main. Only in the
# template repository itself; in a project made from it, this does nothing.
#
# "Use this template" copies every file. The files below are a new user's
# project record (where things stand, the slices, the lessons), so in the
# template they stay exactly as it ships them: a session maintaining the kit
# keeps its own notes outside the repo. Exit 0: allowed. Exit 1: refused.
# To change the template's starting text on purpose: TEMPLATE_DOCS_CHANGE=1 npm run ship
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

TEMPLATE_REPO="${TEMPLATE_REPO:-tpcortese/idea-to-live}"
# GitHub ignores case in owner and repository names, so this comparison does too.
slug=$({ git remote get-url origin 2>/dev/null || true; } | sed -E 's#(\.git)?/*$##; s#^.*[:/]([^/]+/[^/]+)$#\1#' | tr '[:upper:]' '[:lower:]')
[ -n "$slug" ] && [ "$slug" = "$(echo "$TEMPLATE_REPO" | tr '[:upper:]' '[:lower:]')" ] || exit 0
[ "${TEMPLATE_DOCS_CHANGE:-}" = "1" ] && exit 0

changed=$(git diff --name-only origin/main...HEAD -- docs/status.md docs/lessons.md docs/vision.md docs/architecture.md docs/slices \
  | grep -v -x 'docs/slices/README.md' || true)
if [ -n "$changed" ]; then
  echo "ship: this is the $TEMPLATE_REPO template itself. These files are a new user's project record and stay as the template ships them:" >&2
  echo "$changed" | sed 's/^/  /' >&2
  echo "ship: undo those changes and keep notes about maintaining the kit outside the repo." >&2
  echo "ship: if you meant to change the template's starting text, ship with TEMPLATE_DOCS_CHANGE=1." >&2
  exit 1
fi
exit 0
