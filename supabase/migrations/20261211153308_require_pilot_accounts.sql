-- Deploy the cookie-authenticated application before applying this migration.
-- Published observations remain identical; only account access changes.
revoke select on public.observation_datasets, public.measurement_cells, public.displacement_observations from anon;
alter policy "Read published datasets" on public.observation_datasets to authenticated;
alter policy "Read eligible published cells" on public.measurement_cells to authenticated;
alter policy "Read eligible published histories" on public.displacement_observations to authenticated;

-- Anonymous Supabase Auth sessions also use the authenticated role.
-- Restrictive policies keep the existing publication/mask conditions intact.
create policy "Require registered analyst" on public.observation_datasets
  as restrictive for select to authenticated
  using ((select auth.uid()) is not null and (select auth.jwt()->>'is_anonymous') = 'false');
create policy "Require registered analyst" on public.measurement_cells
  as restrictive for select to authenticated
  using ((select auth.uid()) is not null and (select auth.jwt()->>'is_anonymous') = 'false');
create policy "Require registered analyst" on public.displacement_observations
  as restrictive for select to authenticated
  using ((select auth.uid()) is not null and (select auth.jwt()->>'is_anonymous') = 'false');
