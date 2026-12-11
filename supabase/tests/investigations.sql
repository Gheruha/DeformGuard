begin;
insert into auth.users(id) values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
insert into public.observation_datasets(id,region_id,manifest,content_sha256,status,cell_count,epoch_count,observation_count,first_date,last_date,review,published_at)
values ('case-fixture','umka','{"catalogue_url":"https://example.test","limitations":[]}',repeat('a',64),'published',1,2,2,'2020-01-01','2020-01-13','{"status":"approved_regional_archive","blockers":[]}',now());
insert into public.measurement_cells values ('case-fixture','r1c1',1,1,20,44,20.01,44.01,true,'{}');
insert into public.displacement_observations values ('case-fixture','r1c1','2020-01-01',0),('case-fixture','r1c1','2020-01-13',null);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","is_anonymous":false}',true);
insert into public.investigations(id,title,question,dataset_id,cell_id,window_start,cutoff)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Test case','What needs verification?','case-fixture','r1c1','2020-01-01','2020-01-13');
do $$ begin
  if (select count(*) from public.investigations) <> 1 then raise exception 'Owner cannot reopen case'; end if;
  if (select evidence->'observations'->0->>'displacement_mm' from public.investigations) <> '0' then raise exception 'Zero lost'; end if;
  if (select evidence->'observations'->1->'displacement_mm' from public.investigations) <> 'null'::jsonb then raise exception 'Missing value lost'; end if;
  begin update public.investigations set owner_id='22222222-2222-4222-8222-222222222222'; raise exception 'Owner changed'; exception when insufficient_privilege then null; end;
  begin update public.investigations set evidence='{}'; raise exception 'Evidence changed'; exception when insufficient_privilege then null; end;
  begin update public.investigations set status='follow_up_planned'; raise exception 'Empty action accepted'; exception when check_violation then null; end;
  begin update public.investigations set status='closed'; raise exception 'Empty closure accepted'; exception when check_violation then null; end;
  begin delete from public.investigations; raise exception 'Delete allowed'; exception when insufficient_privilege then null; end;
end $$;
update public.investigations set status='needs_review',analyst_note='Review the gap' where revision=1;
do $$ declare affected integer; begin
  update public.investigations set title='Stale update' where revision=1;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Stale update overwrote case'; end if;
  if (select revision from public.investigations) <> 2 then raise exception 'Revision did not advance'; end if;
end $$;
update public.investigations set status='follow_up_planned',next_action='Obtain field measurements' where revision=2;
update public.investigations set status='closed',closure_note='Evidence handed to reviewer' where revision=3;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","is_anonymous":false}',true);
do $$ declare affected integer; begin
  if exists (select 1 from public.investigations) then raise exception 'Another analyst read the case'; end if;
  update public.investigations set title='Wrong analyst' where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Another analyst updated the case'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","is_anonymous":true}',true);
do $$ begin
  begin insert into public.investigations(title,question,dataset_id,cell_id,window_start,cutoff) values ('Guest','Question','case-fixture','r1c1','2020-01-01','2020-01-13'); raise exception 'Guest wrote case'; exception when insufficient_privilege or no_data_found then null; end;
end $$;
set local role anon;
do $$ begin
  begin perform * from public.investigations; raise exception 'Public read allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
-- Source changes cannot silently change the evidence captured in an existing case.
update public.displacement_observations set displacement_mm=99 where dataset_id='case-fixture';
do $$ begin
  if (select evidence->'observations'->0->>'displacement_mm' from public.investigations) <> '0' then raise exception 'Snapshot drifted'; end if;
end $$;
rollback;
