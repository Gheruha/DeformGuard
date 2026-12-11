-- Run only against an isolated test database. All fixtures roll back.
begin;
create function pg_temp.assert_true(condition boolean, message text) returns void language plpgsql as $$
begin if condition is not true then raise exception '%',message; end if; end $$;
create function pg_temp.rejects(command text) returns void language plpgsql as $$
declare rejected boolean := false;
begin
  begin execute command; exception when others then rejected := true; end;
  if not rejected then raise exception 'Expected rejection: %',command; end if;
end $$;

create temp table fixture(payload jsonb);
insert into fixture values ('{
  "id":"test-regional-import",
  "manifest":{"schema_version":1,"region_id":"umka","epoch_count":3,"first_date":"2020-01-01","last_date":"2020-01-25","units":"mm","positive_direction":"toward_satellite","crs":"EPSG:4326","source_variable":"cum","source_sample_sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","mask_sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","licence":"test-only","reference_area":"0:1/0:1"},
  "cells":[
    {"cell_id":"r1c1","source_row":1,"source_col":1,"west":20.0,"east":20.01,"south":44.0,"north":44.01,"mask_passed":true,"quality":{}},
    {"cell_id":"r1c2","source_row":1,"source_col":2,"west":20.01,"east":20.02,"south":44.0,"north":44.01,"mask_passed":false,"quality":{}}],
  "observations":[
    {"cell_id":"r1c1","observed_on":"2020-01-01","displacement_mm":0},
    {"cell_id":"r1c1","observed_on":"2020-01-13","displacement_mm":null},
    {"cell_id":"r1c1","observed_on":"2020-01-25","displacement_mm":2},
    {"cell_id":"r1c2","observed_on":"2020-01-01","displacement_mm":0},
    {"cell_id":"r1c2","observed_on":"2020-01-13","displacement_mm":1},
    {"cell_id":"r1c2","observed_on":"2020-01-25","displacement_mm":2}]
}');
select public.stage_observation_dataset(payload) from fixture;
select public.stage_observation_dataset(payload) from fixture;
select pg_temp.assert_true((select count(*)=6 from public.displacement_observations),'Idempotent import duplicated observations');
select pg_temp.assert_true((select count(*)=1 from public.displacement_observations where displacement_mm is null),'Missing value lost');
select pg_temp.rejects(format('select public.stage_observation_dataset(%L::jsonb)',jsonb_set(payload,'{manifest,title}','"changed"'))) from fixture;
select pg_temp.rejects(format('select public.stage_observation_dataset(%L::jsonb)',jsonb_set(jsonb_set(payload,'{id}','"test-bad"'),'{observations,0,cell_id}','"r99c99"'))) from fixture;
select pg_temp.assert_true(not exists(select 1 from public.observation_datasets where id='test-bad'),'Failed import left a partial dataset');
select pg_temp.rejects(format('select public.stage_observation_dataset(%L::jsonb)',jsonb_set(jsonb_set(payload,'{id}','"test-bad"'),'{observations,0,displacement_mm}','"NaN"'))) from fixture;
select pg_temp.rejects(format('select public.stage_observation_dataset(%L::jsonb)',jsonb_set(jsonb_set(payload,'{id}','"test-bad"'),'{observations,1,observed_on}','"2020-01-01"'))) from fixture;
select pg_temp.rejects(format('select public.stage_observation_dataset(%L::jsonb)',jsonb_set(jsonb_set(payload,'{id}','"test-bad"'),'{observations,1,observed_on}','"2020-01-14"'))) from fixture;
select pg_temp.rejects($cmd$select public.publish_observation_dataset('test-regional-import','{}')$cmd$);

set local role anon;
select pg_temp.rejects('select * from public.observation_datasets');
select pg_temp.rejects('select * from public.measurement_cells');
select pg_temp.rejects('select * from public.displacement_observations');
select pg_temp.assert_true(not has_function_privilege(current_user,'public.stage_observation_dataset(jsonb)','EXECUTE'),'Anonymous can stage imports');
select pg_temp.assert_true(not has_function_privilege(current_user,'public.publish_observation_dataset(text,jsonb)','EXECUTE'),'Anonymous can publish imports');
select pg_temp.rejects($cmd$update public.observation_datasets set status='published'$cmd$);
reset role;

select public.publish_observation_dataset('test-regional-import','{
 "status":"approved_regional_archive","dataset_id":"test-regional-import",
 "source_sample_sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
 "mask_sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
 "blockers":[],"conventions":"Test fixture only: these are synthetic values for permission checks.",
 "limitations":"This fixture is not scientific data and must never be published outside this rolled-back test."}'::jsonb
 || jsonb_build_object('content_sha256',(select content_sha256 from public.observation_datasets where id='test-regional-import')));
set local role anon;
select pg_temp.rejects('select * from public.observation_datasets');
select pg_temp.rejects('select * from public.measurement_cells');
select pg_temp.rejects('select * from public.displacement_observations');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","is_anonymous":true}';
select pg_temp.assert_true((select count(*)=0 from public.observation_datasets),'Anonymous auth user can read datasets');
select pg_temp.assert_true((select count(*)=0 from public.measurement_cells),'Anonymous auth user can read cells');
select pg_temp.assert_true((select count(*)=0 from public.displacement_observations),'Anonymous auth user can read observations');
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333"}';
select pg_temp.assert_true((select count(*)=0 from public.observation_datasets),'Missing anonymous claim did not fail closed');
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","is_anonymous":false}';
select pg_temp.assert_true((select count(*)=1 from public.observation_datasets),'Published dataset not readable');
select pg_temp.assert_true((select count(*)=1 from public.measurement_cells),'Masked cell leaked');
select pg_temp.assert_true((select count(*)=3 from public.displacement_observations),'Masked history leaked or dates lost');
select pg_temp.assert_true((select count(*)=1 from public.displacement_observations where displacement_mm is null),'Registered-user missing value lost');
reset role;
set local role authenticated;
select pg_temp.assert_true((select count(*)=3 from public.displacement_observations),'Authenticated policy differs');
select pg_temp.assert_true(not has_function_privilege(current_user,'public.publish_observation_dataset(text,jsonb)','EXECUTE'),'Authenticated can publish');
select pg_temp.rejects($cmd$delete from public.displacement_observations$cmd$);
select pg_temp.rejects($cmd$insert into public.displacement_observations values ('test-regional-import','r1c1','2020-02-01',3)$cmd$);
reset role;
-- Failed attempts cannot replace or mutate the previous public release.
select pg_temp.assert_true((select status='published' from public.observation_datasets where id='test-regional-import'),'Last published release changed');
rollback;
