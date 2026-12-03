#!/usr/bin/env bash
# SessionStart hook: orient a fresh session in one screen. Whatever this prints
# is added to Claude's context.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
if [ -f package.json ] && [ ! -d node_modules ]; then
  npm install --no-audit --no-fund >/dev/null 2>&1 || echo "npm install failed: run it and read the error before anything else."
fi
if [ ! -f docs/vision.md ]; then
  echo "This project has no vision yet. When the owner says 'let's begin', load the 'vision' skill."
else
  echo "=== docs/status.md ==="
  sed -n '1,40p' docs/status.md 2>/dev/null
  open=$(grep -l -E '^Status: (draft|ready|building)' docs/slices/*.md 2>/dev/null | tr '\n' ' ')
  [ -n "$open" ] && echo "Open slices: $open"
fi
echo "Done means: 'npm run check' is green and its output is in your reply. Live means: 'npm run ship' said LIVE."
exit 0
