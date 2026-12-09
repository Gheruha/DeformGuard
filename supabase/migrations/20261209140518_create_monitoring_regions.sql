-- Public pilot configuration only. This table contains no observations,
-- monitoring coverage, hazard assessments, or inspection recommendations.
begin;

create table public.monitoring_regions (
    id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name text not null check (length(btrim(name)) > 0),
    country text not null check (length(btrim(country)) > 0),
    asset_focus text not null check (length(btrim(asset_focus)) > 0),
    created_at timestamptz not null default now()
);

comment on table public.monitoring_regions is
    'Public pilot catalog. A row is project configuration, not evidence that monitoring data exists.';
comment on column public.monitoring_regions.created_at is
    'Catalog row creation time; never use as a satellite observation or ingestion date.';

alter table public.monitoring_regions enable row level security;

-- Remove any default table privileges, then expose only catalog reads.
-- Both SQL privileges and RLS must allow a request; there are no write policies.
revoke all on table public.monitoring_regions from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on table public.monitoring_regions to anon, authenticated;

create policy "Public can read the pilot catalog"
    on public.monitoring_regions
    for select
    to anon, authenticated
    using (true);

-- This seed is required application configuration, so it travels with the
-- migration for both hosted and local databases. Do not invent measurements.
insert into public.monitoring_regions (id, name, country, asset_focus)
values ('umka', 'Umka', 'Serbia', 'State Road 26');

commit;
