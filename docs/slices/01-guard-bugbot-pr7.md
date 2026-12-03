# 01. The command guard closes the gaps Bugbot found on PR #7

Status: shipped
Date: 2026-12-03

# The ask (frozen at the owner's yes)

## What a person can do when this is done

The owner can trust that the four ways Bugbot found to slip a dangerous command past the guard on PR #7 are now stopped.

## Size

- One slice. A fix to the kit's own safety hook, not to the app; nothing on the live site changes.
- Touches outside input (command text), so the security reviewer reads the diff.
- The owner said "fix the four open ones" and "ship it once the verifier passes".

## The checks that prove it

- [x] `echo 'rm -rf /' | bash`, `printf 'git push origin main' | sh` and `cat <<X | bash` with a dangerous body are refused.
- [x] A heredoc to `bash -s -- arg` is read and refused when dangerous.
- [x] `echo x >& .env` is refused, while `>&2`, `2>&1` and `>&-` still work.
- [x] `xargs -i rm -rf /` is refused, while a scoped `xargs -i rm -rf .next/cache/{}` is allowed.
- [x] Nothing the guard refused before is allowed now.

## What this leaves out

The routes into a shell the guard does not follow, listed in the parking lot in `docs/status.md`.

# The plan (kept true to the code)

## How it will be built

`.claude/hooks/guard-bash.mjs`: read text piped from echo, printf or a cat heredoc into a shell; parse shell options so `-s` with arguments, `-o` values and `/dev/stdin` are understood; refuse a shell fed a pipe whose text cannot be read; treat `>& file` and `>| file` as file redirects; parse xargs options the way GNU xargs does. Each guard gets a test in `scripts/guards.test.mjs` that makes it fire, plus the safe forms that must stay allowed.

# Review history

2026-12-03 · verifier @ be1b79a · PASS · its Low findings (`| cat | bash`, `/dev/stdin`, `xargs -ri`) fixed in 1cbd494
2026-12-03 · security-reviewer (diff) @ be1b79a · PASS WITH CONDITIONS · five Mediums fixed in 1cbd494 (`-euo pipefail`, `-c` after `--`, printf formats, `>|`, unreadable piped stdin refused)
2026-12-03 · security-reviewer (diff) @ 1cbd494 · PASS WITH CONDITIONS · no regressions; condition was an overclaiming header line, reworded in 795d483. Its further routes (`$( )` in `-c` text, `<( )`, `source`, groups after a pipe, xargs running a shell, abbreviated xargs options, other shells) were not fixed: each new parsing rule opened the next review's findings, the guard is a seatbelt by design, and none is a regression. Parked in docs/status.md for the owner.
2026-12-03 · verifier @ 1cbd494 · FAIL · regression: `bash -oe pipefail -c '...'` no longer judged; fixed with a test, along with quoted `"-e"` to echo and `printf --`. Missing slice file: this file.
2026-12-03 · verifier @ a2edc8e · PASS · no regressions across four versions and a 1,413-case fuzz; `bash +c` and dash's `sh -cs` (both older, Low) parked in docs/status.md
2026-12-03 · Bugbot on PR #8 · two findings: `bash -posix -c` (a regression from this slice) and `echo ../.. | cat | xargs -i` (older). Follow-up: the word after any `-c`-shaped argument is judged; the xargs climb check walks the whole pipe.
2026-12-03 · verifier @ eb59767 · FAIL · a cat/tee pass-through let a heredoc or `< file` hide what a shell runs; reverted in ae05aef
2026-12-03 · verifier @ ae05aef · PASS · nothing looser than the shipped 67919ef across ~17,000 commands; older gaps it found parked in docs/status.md. Decision with the owner: from here, a guard finding is fixed only if it is a regression; everything else is parked.
