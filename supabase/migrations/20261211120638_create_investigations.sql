begin;

create table public.investigations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 120),
  question text not null check (length(btrim(question)) between 1 and 2000),
  next_action text not null default '' check (length(next_action) <= 2000),
  analyst_note text not null default '' check (length(analyst_note) <= 1500),
  status text not null default 'draft' check (status in ('draft','needs_review','follow_up_planned','closed')),
  closure_note text not null default '' check (length(closure_note) <= 2000),
  dataset_id text not null,
  cell_id text not null,
  window_start date not null,
  cutoff date not null check (cutoff >= window_start),
  evidence jsonb not null check (jsonb_typeof(evidence) = 'object' and octet_length(evidence::text) <= 1048576),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (dataset_id,cell_id) references public.measurement_cells(dataset_id,cell_id),
  check (status <> 'follow_up_planned' or length(btrim(next_action)) > 0),
  check (status <> 'closed' or length(btrim(closure_note)) > 0)
);
create index investigations_owner_updated on public.investigations(owner_id,updated_at desc,id);
create index investigations_source on public.investigations(dataset_id,cell_id);
comment on table public.investigations is 'Private analyst workflow. Status tracks a case, never ground safety. Evidence is captured by the database and immutable.';

alter table public.investigations enable row level security;
revoke all on public.investigations from public,anon,authenticated;
grant select on public.investigations to authenticated;
grant insert (id,title,question,next_action,analyst_note,dataset_id,cell_id,window_start,cutoff) on public.investigations to authenticated;
grant update (title,question,next_action,analyst_note,status,closure_note) on public.investigations to authenticated;
create policy "Read own investigations" on public.investigations for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Create own investigations" on public.investigations for insert to authenticated
  with check ((select auth.uid()) = owner_id and coalesce((select auth.jwt()->>'is_anonymous'),'false') = 'false');
create policy "Update own investigations" on public.investigations for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

-- Invoker rights: the source must be readable through the caller's existing RLS.
create function public.capture_investigation_evidence() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare d public.observation_datasets; c public.measurement_cells; selected_rows jsonb;
begin
  if tg_op = 'UPDATE' then
    if (new.id,new.owner_id,new.dataset_id,new.cell_id,new.window_start,new.cutoff,new.evidence,new.created_at,new.revision)
      is distinct from (old.id,old.owner_id,old.dataset_id,old.cell_id,old.window_start,old.cutoff,old.evidence,old.created_at,old.revision) then
      raise exception 'Case ownership and captured evidence cannot be changed';
    end if;
    new.revision := old.revision + 1;
    new.updated_at := clock_timestamp();
    return new;
  end if;
  if auth.uid() is null or new.owner_id is distinct from auth.uid() then raise exception 'Analyst sign-in required'; end if;
  select * into strict d from public.observation_datasets where id = new.dataset_id and status = 'published';
  select * into strict c from public.measurement_cells where dataset_id = new.dataset_id and cell_id = new.cell_id and mask_passed;
  if new.window_start < d.first_date or new.cutoff > d.last_date or new.window_start > new.cutoff then
    raise exception 'Case period is outside the published archive';
  end if;
  select jsonb_agg(jsonb_build_object('observed_on',observed_on,'displacement_mm',displacement_mm) order by observed_on)
    into selected_rows from public.displacement_observations
    where dataset_id = d.id and cell_id = c.cell_id and observed_on between new.window_start and new.cutoff;
  if selected_rows is null then raise exception 'Case period has no acquisitions'; end if;
  new.evidence := jsonb_build_object('version',1,'analysis_version','regional-theil-sen-v1',
    'dataset',jsonb_build_object('id',d.id,'firstDate',d.first_date,'lastDate',d.last_date,'epochs',d.epoch_count,
      'source',d.manifest->>'catalogue_url','attribution',d.manifest->>'attribution',
      'reference',d.manifest->>'reference_area','frame',d.manifest->>'source_frame',
      'provenance',jsonb_build_object('contentSha256',d.content_sha256,'publishedAt',d.published_at,
        'sourceSampleSha256',d.manifest->>'source_sample_sha256','sourceProduct',d.manifest->>'source_url',
        'licence',d.manifest->>'licence','processing',d.manifest->>'processing','limitations',d.manifest->'limitations')),
    'cell',to_jsonb(c),'observations',selected_rows);
  new.status := 'draft';
  new.revision := 1;
  new.created_at := clock_timestamp();
  new.updated_at := new.created_at;
  return new;
end;
$$;
revoke all on function public.capture_investigation_evidence() from public,anon,authenticated;
create trigger preserve_investigation_evidence before insert or update on public.investigations
  for each row execute function public.capture_investigation_evidence();

commit;
