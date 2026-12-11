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
# Minimal auth primitives for policy tests; no hosted users or credentials involved.
"$PG_BIN/psql" "${psql_args[@]}" <<'SQL'
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb) $$;
grant usage on schema auth to anon,authenticated,service_role;
grant execute on function auth.uid(),auth.jwt() to anon,authenticated,service_role;
SQL
for migration in supabase/migrations/*.sql; do
  "$PG_BIN/psql" "${psql_args[@]}" -f "$migration" > "$task_db_dir/migration.log"
done
for test_file in supabase/tests/*.sql; do
  "$PG_BIN/psql" "${psql_args[@]}" -f "$test_file" > "$task_db_dir/test.log"
  printf 'Passed %s\n' "$test_file"
done
node scripts/data/release-test-sql.mjs --retain > "$task_db_dir/release.sql"
"$PG_BIN/psql" "${psql_args[@]}" -f "$task_db_dir/release.sql" > "$task_db_dir/release.log"
printf 'Passed real-release import, publication, retries and registered-user counts\n'
# Exercise the exact trigger output through the TypeScript reader and exporters.
"$PG_BIN/psql" "${psql_args[@]}" -tA > "$task_db_dir/case.json" <<'SQL'
begin;
insert into auth.users(id) values ('33333333-3333-4333-8333-333333333333');
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","is_anonymous":false}';
with saved as (
  insert into public.investigations(title,question,dataset_id,cell_id,window_start,cutoff)
  select 'Isolated real-data verification','Which independent measurements would help?',id,'r76c206','2023-02-27','2024-02-27'
  from public.observation_datasets where id like 'umka-regional-%' and status='published'
  returning *
) select row_to_json(saved) from saved;
rollback;
SQL
node --import tsx scripts/test-case-evidence.ts "$task_db_dir/case.json"
