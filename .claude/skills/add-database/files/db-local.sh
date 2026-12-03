#!/usr/bin/env bash
# Starts the session's own throwaway Postgres and applies every migration to it.
# This is where a session does its database work; it never touches the live one.
# Prints the DATABASE_URL to use for this session's commands.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
if ! pg_isready -q -h localhost 2>/dev/null; then
  service postgresql start >/dev/null 2>&1 || sudo service postgresql start >/dev/null
  for _ in $(seq 1 20); do pg_isready -q -h localhost && break; sleep 0.5; done
fi
run() { if [ "$(id -u)" = "0" ]; then su postgres -c "$1"; else sudo -u postgres bash -c "$1"; fi; }
run "psql -qtAc \"select 1 from pg_roles where rolname='dev'\" | grep -q 1 || psql -qc \"create role dev login password 'dev' createdb\""
if [ "${1:-}" = "--reset" ]; then run "dropdb --if-exists app_dev"; fi
run "psql -qtAc \"select 1 from pg_database where datname='app_dev'\" | grep -q 1 || createdb -O dev app_dev"
export DATABASE_URL="postgres://dev:dev@localhost:5432/app_dev"
node scripts/migrate.mjs
echo "DATABASE_URL=$DATABASE_URL"
