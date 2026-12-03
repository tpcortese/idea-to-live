#!/usr/bin/env bash
# SessionStart hook: orient a fresh session in one screen. Whatever this prints
# is added to Claude's context.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
if [ -f package.json ] && [ ! -d node_modules ]; then
  npm install --no-audit --no-fund >/dev/null 2>&1 || echo "npm install failed: run it and read the error before anything else."
fi

# A new session starts from main. Work another session pushed but never shipped
# lives on its own branch, and is invisible from here unless we look.
if git fetch -q origin '+refs/heads/*:refs/remotes/origin/*' 2>/dev/null; then
  current=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "")
  for ref in $(git for-each-ref --format='%(refname:short)' refs/remotes/origin | grep -v -E '^origin/(main|HEAD)$|^origin$'); do
    [ "$ref" = "origin/$current" ] && continue
    ahead=$(git rev-list --count "origin/main..$ref" 2>/dev/null || echo 0)
    [ "$ahead" -gt 0 ] || continue
    when=$(git log -1 --format=%cr "$ref" 2>/dev/null)
    files=$(git diff --name-only "origin/main...$ref" 2>/dev/null | head -8 | tr '\n' ' ')
    echo "UNSHIPPED WORK on ${ref#origin/} ($ahead commits, last $when): $files"
    unshipped=1
  done
  [ -n "${unshipped:-}" ] && echo "Before starting anything new: tell the owner about the unshipped work above and ask whether to continue it (git merge that branch into this one) or leave it."
fi

# The template repository itself: a session here maintains the kit, not an app.
# GitHub ignores case in owner and repository names, so this comparison does too.
slug=$({ git remote get-url origin 2>/dev/null || true; } | sed -E 's#(\.git)?/*$##; s#^.*[:/]([^/]+/[^/]+)$#\1#' | tr '[:upper:]' '[:lower:]')
template=$(echo "${TEMPLATE_REPO:-tpcortese/idea-to-live}" | tr '[:upper:]' '[:lower:]')
if [ -n "$slug" ] && [ "$slug" = "$template" ]; then
  echo "THIS IS THE TEMPLATE ITSELF ($slug), not a project made from it. Work here changes the kit every new project starts from."
  echo "docs/status.md, docs/lessons.md, docs/slices/ (except README.md), docs/vision.md and docs/architecture.md are a new user's project record: leave them as they are. Do not write a slice file, a Shipped row or a parking-lot entry for kit work; keep maintenance notes in the maintainer's backlog outside the repo. 'npm run ship' refuses changes to those files here."
  is_template=1
fi

if [ -n "${is_template:-}" ]; then
  : # the template has no vision of its own; "let's begin" belongs to projects made from it
elif [ ! -f docs/vision.md ]; then
  echo "This project has no vision on this branch yet. If no unshipped branch above holds one, load the 'vision' skill when the owner says 'let's begin'."
else
  echo "=== docs/status.md ==="
  sed -n '1,40p' docs/status.md 2>/dev/null
  open=$(grep -l -E '^Status: (draft|ready|building)' docs/slices/*.md 2>/dev/null | tr '\n' ' ')
  [ -n "$open" ] && echo "Open slices: $open"
fi
echo "Done means: 'npm run check' is green and its output is in your reply. Live means: 'npm run ship' said LIVE."
echo "Before you stop, every time: commit and push this branch, so the next session can see the work."
exit 0
