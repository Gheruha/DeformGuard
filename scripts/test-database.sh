#!/usr/bin/env bash
set -euo pipefail
# Isolated socket-only PostgreSQL. Never uses the project's Supabase credentials.
PG_BIN=${PG_BIN:-$(pg_config --bindir)}
task_db_dir=$(mktemp -d /tmp/deformguard-db.XXXXXX)
cleanup() {
  "$PG_BIN/pg_ctl" -D "$task_db_dir/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$task_db_dir"
}
trap cleanup EXIT
"$PG_BIN/initdb" -D "$task_db_dir/data" -A trust --no-locale -E UTF8 > "$task_db_dir/init.log"
"$PG_BIN/pg_ctl" -D "$task_db_dir/data" -l "$task_db_dir/server.log" -o "-h '' -p 55441 -k $task_db_dir" start >/dev/null
psql_args=(-h "$task_db_dir" -p 55441 -d postgres -v ON_ERROR_STOP=1 -X -q)
"$PG_BIN/psql" "${psql_args[@]}" -c 'create role anon; create role authenticated; create role service_role bypassrls;'
for migration in supabase/migrations/*.sql; do
  "$PG_BIN/psql" "${psql_args[@]}" -f "$migration" > "$task_db_dir/migration.log"
done
for test_file in supabase/tests/*.sql; do
  "$PG_BIN/psql" "${psql_args[@]}" -f "$test_file" > "$task_db_dir/test.log"
  printf 'Passed %s\n' "$test_file"
done
node scripts/data/release-test-sql.mjs > "$task_db_dir/release.sql"
"$PG_BIN/psql" "${psql_args[@]}" -f "$task_db_dir/release.sql" > "$task_db_dir/release.log"
printf 'Passed real-release import, publication, retries and anonymous counts\n'
