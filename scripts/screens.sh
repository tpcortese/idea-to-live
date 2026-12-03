#!/usr/bin/env bash
# Screenshots of the built app at phone and laptop width, so a reviewer can
# look at a screen instead of reasoning about it from code.
#   npm run screens -- / /pricing        (paths; default is /)
# Needs `npm run build` first. Writes PNGs to .screens/ (ignored by git).
# Shows the light theme; check the dark theme on a real device.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
chrome="${CHROME_PATH:-$(command -v google-chrome || command -v chromium || true)}"
if [ -z "$chrome" ]; then
  echo "screens: no headless browser in this session. Say so in your report; the owner's phone is the check."
  exit 3
fi
[ -d .next ] || { echo "screens: run npm run build first." >&2; exit 1; }
port="${SCREENS_PORT:-3210}"
mkdir -p .screens
npx next start -p "$port" >/tmp/screens-server.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for _ in $(seq 1 40); do curl -s -o /dev/null "http://localhost:$port/" && break; sleep 0.5; done
[ "$#" -gt 0 ] || set -- /
for path in "$@"; do
  name=$(echo "$path" | sed -E 's#^/##; s#[^A-Za-z0-9]+#-#g; s#^$#home#')
  for size in "phone 390,844" "laptop 1280,800"; do
    label=${size%% *}; dims=${size##* }
    "$chrome" --headless=new --no-sandbox --disable-gpu --hide-scrollbars \
      --window-size="$dims" --screenshot=".screens/$name-$label.png" \
      "http://localhost:$port$path" >/dev/null 2>&1 || true
    [ -f ".screens/$name-$label.png" ] && echo "screens: .screens/$name-$label.png" || echo "screens: could not capture $path at $label"
  done
done
