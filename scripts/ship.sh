#!/usr/bin/env bash
# The one road to the live site.
#   npm run ship                 check, push, pull request, merge to main, confirm it is live
#   npm run ship -- --check-only confirm the live site serves what main holds
#
# Vercel deploys main on every merge, so "merged" and "live" are a few minutes
# apart. This script closes that gap: it waits until the live site reports the
# commit it was built from. It can take several minutes; run it with a
# 10-minute timeout. Exit codes: 0 live, 1 failed, 3 merged but the live check
# could not reach the site (confirm with the Vercel connector instead).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

live_url() { grep -m1 -Eo '^Live: +https?://[^ ]+' docs/status.md 2>/dev/null | sed -E 's/^Live: +//; s#/+$##' || true; }

# One request to the live site's health route. Prints "<http code> <build id>".
# A failed connection is code 000. (Capture the exit status separately: curl
# already prints 000 itself when it cannot connect.)
probe() {
  local url="$1" code build=""
  code=$(curl -sS -o /tmp/ship-health.json -w '%{http_code}' --max-time 10 "$url/api/health" 2>/dev/null) || code=000
  if [ "$code" = "200" ]; then
    build=$(node -e 'try{process.stdout.write(String(JSON.parse(require("fs").readFileSync("/tmp/ship-health.json","utf8")).build||""))}catch{}')
  fi
  echo "$code $build"
}

poll_live() {
  local sha="$1" url; url="$(live_url)"
  if [ -z "$url" ]; then
    echo "ship: no 'Live: https://...' line in docs/status.md yet, so the live check is skipped."
    return 0
  fi
  echo "ship: waiting for $url to serve build ${sha:0:7}"
  local i=0 code build
  while [ "$i" -lt "${SHIP_POLLS:-40}" ]; do
    read -r code build <<<"$(probe "$url")"
    if [ "$code" = "200" ] && [ "$build" = "$sha" ]; then echo "ship: LIVE  $url"; return 0; fi
    if [ "$code" = "401" ]; then
      echo "ship: $url asks for a Vercel login. That is a deployment address, not the production domain." >&2
      echo "ship: put the production domain (Vercel > Project > Domains) on the Live: line of docs/status.md." >&2
      return 3
    fi
    if [ "$i" -ge 2 ] && { [ "$code" = "000" ] || [ "$code" = "403" ] || [ "$code" = "407" ]; }; then
      echo "ship: this session cannot reach $url (HTTP $code)." >&2
      echo "ship: confirm the deployment with the Vercel connector, or allow the domain in the cloud environment." >&2
      return 3
    fi
    i=$((i + 1)); sleep "${SHIP_POLL_SECONDS:-15}"
  done
  echo "ship: the live site has not picked up ${sha:0:7} after waiting. Look at the Vercel deployment before calling it live." >&2
  return 1
}

if [ "${1:-}" = "--check-only" ]; then
  git fetch -q origin main
  poll_live "$(git rev-parse origin/main)"; exit $?
fi

npm run check
npm run build

if [ -n "$(git status --porcelain)" ]; then
  echo "ship: there are uncommitted changes. Commit them with a message that says why, then ship." >&2
  exit 1
fi

branch=$(git rev-parse --abbrev-ref HEAD)
if [ "$branch" = "main" ]; then
  echo "ship: you are on main. Work on the session's own branch and ship from there." >&2
  exit 1
fi

slug=$(git remote get-url origin | sed -E 's#(\.git)?/*$##; s#^.*[:/]([^/]+/[^/]+)$#\1#')
git fetch -q origin main
if ! git merge --no-edit origin/main; then
  echo "ship: main has changes that conflict with this branch. Resolve them, run the check, and ship again." >&2
  exit 1
fi

# A slice that touches data, accounts or keys ships with a security review on record.
sensitive=$(git diff --name-only origin/main...HEAD | grep -E '^(app/api/|lib/auth/|lib/db\.ts$|db/migrations/|proxy\.ts$|scripts/migrate\.mjs$)' || true)
if [ -n "$sensitive" ]; then
  reviewed=$(git diff --name-only origin/main...HEAD -- docs/slices | grep -v 'README\.md$' | xargs -r grep -l -E '^[0-9]{4}-[0-9]{2}-[0-9]{2} .*security-reviewer' 2>/dev/null || true)
  if [ -z "$reviewed" ]; then
    echo "ship: this change touches code that guards data or access:" >&2
    echo "$sensitive" | sed 's/^/  /' >&2
    echo "ship: run the security-reviewer agent, then record its verdict under 'Review history' in the slice file." >&2
    exit 1
  fi
fi

git push -u origin "$branch"

title=$(git log -1 --format=%s)
number=$(gh api "repos/$slug/pulls?head=${slug%%/*}:$branch&base=main&state=open" --jq '.[0].number // empty')
if [ -z "$number" ]; then
  number=$(gh api "repos/$slug/pulls" -f title="$title" -f head="$branch" -f base=main \
    -f body="Shipped by \`npm run ship\`. The slice file in docs/slices/ says what this does and how it was checked." --jq '.number')
fi
head_sha=$(git rev-parse HEAD)
merged=$(gh api -X PUT "repos/$slug/pulls/$number/merge" -f merge_method=merge -f sha="$head_sha" --jq '.sha')
echo "ship: merged pull request #$number into main (${merged:0:7})"

git fetch -q origin main
git merge -q --ff-only origin/main
poll_live "$merged"
