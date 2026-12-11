alter policy "Create own investigations" on public.investigations
  with check ((select auth.uid()) = owner_id and coalesce((select auth.jwt())->>'is_anonymous','false') = 'false');
