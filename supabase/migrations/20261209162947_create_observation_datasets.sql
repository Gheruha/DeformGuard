begin;

create table public.observation_datasets (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  region_id text not null references public.monitoring_regions(id),
  manifest jsonb not null check (jsonb_typeof(manifest) = 'object'),
  content_sha256 text not null check (content_sha256 ~ '^[a-f0-9]{64}$'),
  status text not null default 'staged' check (status in ('staged','published')),
  cell_count integer not null check (cell_count between 1 and 1000),
  epoch_count integer not null check (epoch_count between 2 and 10000),
  observation_count integer not null check (observation_count between 2 and 50000),
  first_date date not null,
  last_date date not null check (last_date > first_date),
  review jsonb,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  check (observation_count = cell_count * epoch_count),
  check (status <> 'published' or coalesce((published_at is not null and review is not null
    and review->>'status' = 'approved_regional_archive'
    and review->'blockers' = '[]'::jsonb),false))
);
create index observation_datasets_region_status on public.observation_datasets(region_id,status,published_at desc);

create table public.measurement_cells (
  dataset_id text not null references public.observation_datasets(id),
  cell_id text not null check (cell_id ~ '^r[0-9]+c[0-9]+$'),
  source_row integer not null check (source_row >= 0),
  source_col integer not null check (source_col >= 0),
  west double precision not null check (west >= -180 and west < 180),
  south double precision not null check (south >= -90 and south < 90),
  east double precision not null check (east > -180 and east <= 180),
  north double precision not null check (north > -90 and north <= 90),
  mask_passed boolean not null,
  quality jsonb not null check (jsonb_typeof(quality) = 'object'),
  primary key (dataset_id,cell_id),
  unique (dataset_id,source_row,source_col),
  check (west < east and south < north),
  check (cell_id = 'r' || source_row || 'c' || source_col)
);

create table public.displacement_observations (
  dataset_id text not null,
  cell_id text not null,
  observed_on date not null,
  displacement_mm double precision check (displacement_mm > '-Infinity'::double precision and displacement_mm < 'Infinity'::double precision),
  primary key (dataset_id,cell_id,observed_on),
  foreign key (dataset_id,cell_id) references public.measurement_cells(dataset_id,cell_id)
);
comment on table public.displacement_observations is 'Provider-derived historical LOS estimates. NULL is missing; never zero-fill. Not road-level hazard or safety assessments.';
comment on column public.measurement_cells.mask_passed is 'Finite in the reviewed provider masked raster. This is eligibility, not independent validation or proof of safety.';

alter table public.observation_datasets enable row level security;
alter table public.measurement_cells enable row level security;
alter table public.displacement_observations enable row level security;
revoke all on public.observation_datasets, public.measurement_cells, public.displacement_observations from public, anon, authenticated;
grant select on public.observation_datasets, public.measurement_cells, public.displacement_observations to anon, authenticated;
grant all on public.observation_datasets, public.measurement_cells, public.displacement_observations to service_role;

create policy "Read published datasets" on public.observation_datasets for select to anon,authenticated using (status = 'published');
create policy "Read eligible published cells" on public.measurement_cells for select to anon,authenticated using (
  mask_passed and exists (select 1 from public.observation_datasets d where d.id = dataset_id and d.status = 'published')
);
create policy "Read eligible published histories" on public.displacement_observations for select to anon,authenticated using (
  exists (select 1 from public.measurement_cells c where c.dataset_id = displacement_observations.dataset_id
    and c.cell_id = displacement_observations.cell_id and c.mask_passed)
);

-- One transaction per dataset. Public clients have no EXECUTE privilege.
create function public.stage_observation_dataset(payload jsonb) returns text
language plpgsql security invoker set search_path = '' as $$
declare
  dataset_key text := payload->>'id';
  metadata jsonb := payload->'manifest';
  fingerprint text := encode(sha256(convert_to(payload::text,'UTF8')),'hex');
  existing_hash text;
  inserted integer;
  cells integer;
  epochs integer;
  records integer;
begin
  if jsonb_typeof(payload) is distinct from 'object'
    or jsonb_typeof(metadata) is distinct from 'object'
    or jsonb_typeof(payload->'cells') is distinct from 'array'
    or jsonb_typeof(payload->'observations') is distinct from 'array'
    or metadata->>'schema_version' is distinct from '1'
    or metadata->>'units' is distinct from 'mm'
    or metadata->>'positive_direction' is distinct from 'toward_satellite'
    or metadata->>'crs' is distinct from 'EPSG:4326'
    or metadata->>'source_variable' is distinct from 'cum'
    or coalesce(metadata->>'source_sample_sha256','') !~ '^[a-f0-9]{64}$'
    or coalesce(metadata->>'mask_sha256','') !~ '^[a-f0-9]{64}$'
    or coalesce(metadata->>'reference_area','') = ''
    or coalesce(metadata->>'licence','') = '' then
    raise exception 'Invalid observation manifest';
  end if;
  cells := jsonb_array_length(payload->'cells');
  epochs := (metadata->>'epoch_count')::integer;
  records := jsonb_array_length(payload->'observations');
  if exists (select 1 from jsonb_array_elements(payload->'observations') x
    where not (x ? 'displacement_mm')
      or jsonb_typeof(x->'displacement_mm') not in ('number','null')
      or coalesce(x->>'observed_on','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') then
    raise exception 'Observations require an ISO date and a number or explicit null';
  end if;
  insert into public.observation_datasets(id,region_id,manifest,content_sha256,cell_count,epoch_count,observation_count,first_date,last_date)
    values (dataset_key,metadata->>'region_id',metadata,fingerprint,cells,epochs,records,
      (metadata->>'first_date')::date,(metadata->>'last_date')::date)
    on conflict (id) do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then
    select content_sha256 into existing_hash from public.observation_datasets where id = dataset_key;
    if existing_hash is distinct from fingerprint then raise exception 'Dataset ID already exists with different content'; end if;
    return dataset_key;
  end if;

  insert into public.measurement_cells
    select dataset_key, x.cell_id,x.source_row,x.source_col,x.west,x.south,x.east,x.north,x.mask_passed,x.quality
    from jsonb_to_recordset(payload->'cells') as x(cell_id text,source_row integer,source_col integer,
      west double precision,south double precision,east double precision,north double precision,mask_passed boolean,quality jsonb);
  insert into public.displacement_observations
    select dataset_key,x.cell_id,x.observed_on,x.displacement_mm
    from jsonb_to_recordset(payload->'observations') as x(cell_id text,observed_on date,displacement_mm double precision);
  if exists (select 1 from public.displacement_observations where dataset_id=dataset_key
      group by cell_id having count(*) <> epochs)
    or (select count(distinct observed_on) from public.displacement_observations where dataset_id=dataset_key) <> epochs
    or (select min(observed_on) from public.displacement_observations where dataset_id=dataset_key) <> (metadata->>'first_date')::date
    or (select max(observed_on) from public.displacement_observations where dataset_id=dataset_key) <> (metadata->>'last_date')::date then
    raise exception 'Incomplete or inconsistent acquisition histories';
  end if;
  return dataset_key;
end;
$$;
revoke all on function public.stage_observation_dataset(jsonb) from public,anon,authenticated;
grant execute on function public.stage_observation_dataset(jsonb) to service_role;

create function public.publish_observation_dataset(dataset_key text, source_review jsonb) returns text
language plpgsql security invoker set search_path = '' as $$
declare d public.observation_datasets;
begin
  select * into strict d from public.observation_datasets where id=dataset_key for update;
  if jsonb_typeof(source_review) is distinct from 'object'
    or source_review->>'status' is distinct from 'approved_regional_archive'
    or source_review->>'dataset_id' is distinct from dataset_key
    or source_review->>'content_sha256' is distinct from d.content_sha256
    or source_review->>'source_sample_sha256' is distinct from d.manifest->>'source_sample_sha256'
    or source_review->>'mask_sha256' is distinct from d.manifest->>'mask_sha256'
    or source_review->'blockers' is distinct from '[]'::jsonb
    or length(coalesce(source_review->>'conventions','')) < 40
    or length(coalesce(source_review->>'limitations','')) < 40 then
    raise exception 'A complete source review matching this dataset is required';
  end if;
  if not exists (select 1 from public.measurement_cells c join public.displacement_observations o using (dataset_id,cell_id)
    where c.dataset_id=dataset_key and c.mask_passed and o.displacement_mm is not null) then
    raise exception 'No eligible finite observations';
  end if;
  if d.status = 'published' then
    if d.review is distinct from source_review then raise exception 'Published review is immutable; create a new dataset version'; end if;
    return dataset_key;
  end if;
  update public.observation_datasets set status='published',review=source_review,published_at=now() where id=dataset_key;
  return dataset_key;
end;
$$;
revoke all on function public.publish_observation_dataset(text,jsonb) from public,anon,authenticated;
grant execute on function public.publish_observation_dataset(text,jsonb) to service_role;

-- Some hosted projects expose this platform event-trigger helper by default.
-- Event triggers remain usable by their owner without public EXECUTE grants.
do $$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;
commit;
