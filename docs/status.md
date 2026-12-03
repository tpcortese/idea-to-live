# Status

Live: (not set yet; the vision skill records the address here)
Shipping mode: straight to production

## Now

Nothing started. Say "let's begin".

## Next

(the slice map from the vision conversation goes here)

## Open questions

(questions only the owner can answer, each dated)

## Parking lot

Ideas that are good and not for the current slice. Nothing here is lost.

- **Command guard: routes it does not follow** (2026-12-03, from the security review of the Bugbot fixes on PR #7). `.claude/hooks/guard-bash.mjs` reads text piped or heredoc'd straight into a shell, and refuses a shell fed a pipe it cannot read. It does not follow these, none of which an ordinary command uses: `$( )` inside `bash -c` or `eval` text; `<( )`, `>( )` and `source`/`.`; a shell later inside a group after a pipe (`| (cd x; bash)`); `xargs bash -c`; `sudo -s`/`su` reading stdin; `$'...'` quoting; `bash +c '...'`, which bash runs like `-c`; dash's `sh -cs`, which reads stdin after the `-c` text; `/dev/./stdin`; abbreviated xargs long options and wrappers inside xargs (`xargs sudo rm -rf`); wrappers' long options (`timeout --kill-after`); ksh and busybox sh; `bash -posix -c -- '...'`; xargs items from a group, subshell, `$( )`, printf formats or a file; `bash -login scripts/ship.sh` skipping the preview-first ask (read as `-n`). Each is a small rule; together they are a shell parser. Decide whether any is worth a slice; the header already says the guard is a seatbelt, not a sandbox.

## Shipped

| # | Slice | Date | What a person can do now |
|---|---|---|---|
| 01 | [Guard closes the Bugbot gaps from PR #7](slices/01-guard-bugbot-pr7.md) | 2026-12-03 | Trust that piped scripts, `bash -s` heredocs, `>& .env` and `xargs -i rm` are stopped by the command guard (PR #8) |
