-- Run as the database owner after applying the migration. Works in the
-- Supabase SQL editor or psql; no pgTAP extension is required.
-- All changes are rolled back, including if a write unexpectedly succeeds.
begin;

do $$
declare
    role_name text;
    privilege_name text;
begin
    if not (select relrowsecurity from pg_class where oid = 'public.monitoring_regions'::regclass) then
        raise exception 'monitoring_regions must have RLS enabled';
    end if;

    foreach role_name in array array['anon', 'authenticated'] loop
        if not has_table_privilege(role_name, 'public.monitoring_regions', 'SELECT') then
            raise exception '% must have SELECT privilege', role_name;
        end if;
        foreach privilege_name in array array['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] loop
            if has_table_privilege(role_name, 'public.monitoring_regions', privilege_name) then
                raise exception '% unexpectedly has % privilege', role_name, privilege_name;
            end if;
        end loop;
    end loop;
end;
$$;

set local role anon;
do $$
begin
    if not exists (
        select 1 from public.monitoring_regions
        where id = 'umka' and name = 'Umka' and country = 'Serbia' and asset_focus = 'State Road 26'
    ) then
        raise exception 'Anonymous readers cannot see the Umka pilot';
    end if;
    begin
        insert into public.monitoring_regions (id, name, country, asset_focus)
        values ('policy-test', 'Test', 'Test', 'Test');
        raise exception 'Anonymous INSERT unexpectedly succeeded';
    exception when insufficient_privilege then null;
    end;
    begin
        update public.monitoring_regions set name = 'Changed' where id = 'umka';
        raise exception 'Anonymous UPDATE unexpectedly succeeded';
    exception when insufficient_privilege then null;
    end;
    begin
        delete from public.monitoring_regions where id = 'umka';
        raise exception 'Anonymous DELETE unexpectedly succeeded';
    exception when insufficient_privilege then null;
    end;
end;
$$;

reset role;
set local role authenticated;
do $$
begin
    if not exists (select 1 from public.monitoring_regions where id = 'umka') then
        raise exception 'Authenticated readers cannot see the Umka pilot';
    end if;
    begin
        insert into public.monitoring_regions (id, name, country, asset_focus)
        values ('policy-test', 'Test', 'Test', 'Test');
        raise exception 'Authenticated INSERT unexpectedly succeeded';
    exception when insufficient_privilege then null;
    end;
    begin
        update public.monitoring_regions set name = 'Changed' where id = 'umka';
        raise exception 'Authenticated UPDATE unexpectedly succeeded';
    exception when insufficient_privilege then null;
    end;
    begin
        delete from public.monitoring_regions where id = 'umka';
        raise exception 'Authenticated DELETE unexpectedly succeeded';
    exception when insufficient_privilege then null;
    end;
end;
$$;

reset role;
rollback;
