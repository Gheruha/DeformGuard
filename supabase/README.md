# Supabase foundation

The first migration stores the public pilot catalog used by the Next.js website.
It includes Umka, Serbia, focused on State Road 26. This is project configuration:
there are no coordinates, satellite observations, alerts, or safety conclusions.

The migration was applied to the existing `deformguard` project on 9 December
2026. The setup steps below are for reproducing it in another environment; do
not rerun the CREATE TABLE migration against the already-configured project.

## Hosted setup

1. Select the DeformGuard project in the Supabase dashboard.
2. In **SQL Editor**, run the complete contents of
   `migrations/20261209140518_create_monitoring_regions.sql` once. The migration
   includes the Umka catalog row. Run it in an empty project where this table
   does not already exist; an existing table needs review instead of replacement.
3. Run `tests/monitoring_regions.sql` in SQL Editor. It should complete without
   errors. The test rolls back and verifies public reads plus denied writes.
4. Configure the website's Supabase URL and publishable key as described in the
   root README. This application accepts modern `sb_publishable_` keys only;
   never use a secret or `service_role` key in public environment variables.
5. Reload the website. It should load the Umka catalog from Supabase while still
   reporting that observations are unavailable.

The files themselves do not create a cloud project or apply a migration.
After applying through SQL Editor, keep the filename/date in the team's release
record. If switching later to CLI-managed hosted migrations, reconcile migration
history first so the same migration is not applied twice.

## Optional local database

Install the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)
and start Docker. The commands below target CLI v3, which uses the local database
by default. Check `npx supabase --version` and `npx supabase migration up --help`
for the installed version. From the repository root:

```bash
npx supabase init
npx supabase start
npx supabase migration up
```

`init` creates the local configuration on first use; skip it when a
`supabase/config.jsonc`, `supabase/config.json`, or `supabase/config.toml` already
exists. `start` supplies the local URL and keys.
Use those values only in your ignored local environment file. There is no
separate seed file because the required pilot configuration is in the migration.

With the default local database port, verify permissions using:

```bash
psql 'postgresql://postgres:postgres@127.0.0.1:54322/postgres' \
  -v ON_ERROR_STOP=1 -f supabase/tests/monitoring_regions.sql
```

Use the database URL from `npx supabase status` if your port differs. The sample
password above belongs only to the local development database. Stop the local
stack with `npx supabase stop` when finished. Do not use database-reset commands
against a database whose data you want to keep.

## Access model

`anon` and `authenticated` can select catalog rows. Both roles have all table
privileges revoked first, followed by an explicit SELECT grant and SELECT RLS
policy. They cannot insert, update, delete, truncate, create triggers, or add
foreign-key references. Only trusted database administration writes the catalog
in this feature. User authentication and private team data are future work.

See [feature 002](../docs/features/002-supabase-foundation.md) for acceptance
criteria and the next data milestone. Background references:
[row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
and [local migrations](https://supabase.com/docs/guides/local-development/database-migrations).
The [CLI v3 change](https://supabase.com/changelog/supabase-cli-v3) explains the
local target default and explicit selection of hosted projects.

## Regional observation archive (feature 005)

Migration `20261209164454_create_observation_datasets.sql` was applied to the
hosted DeformGuard project on 9 December 2026. It adds `observation_datasets`,
`measurement_cells`, and `displacement_observations`, plus restricted import
and publish functions. The reviewed nine-cell release is published. Apply both
migrations in order only when creating a fresh environment.

Public SELECT policies require a published dataset and an eligible cell.
Anonymous and authenticated roles have no write or import/publish permissions.
Trusted imports are atomic and idempotent; publication requires a matching
source review and content checksum. The website continues using its public key.

Run all schema/permission tests without touching the hosted database:

```bash
PG_BIN=/opt/homebrew/opt/postgresql@16/bin bash scripts/test-database.sh
```

Adjust `PG_BIN` to your PostgreSQL installation, or put `pg_config` on PATH.
The script creates and removes its own socket-only instance. Its fixtures never
leave that disposable database. See [feature 005](../docs/features/005-observation-import.md)
for the source review, reproducible import, API behavior and verified counts.

## Private investigations

Migrations `20261211120638_create_investigations.sql` and
`20261211121023_optimize_investigation_policy.sql` were applied to the existing
project on 11 December 2026. They add owner-only case storage, database-captured
evidence and revision-checked updates. Authenticated users receive only the
necessary column privileges; anonymous visitors receive no case access.

Auth email delivery and redirect URLs are separate dashboard settings. Follow
[feature 009](../docs/features/009-investigation-workflow.md) before first-account
and deployed acceptance testing. Never disable confirmation or grant public
write permissions to work around setup failures.
