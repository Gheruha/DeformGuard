# 002 - Supabase pilot catalog

## Purpose

Give the first deployed Next.js website a small, real Supabase read path while
the team obtains a validated Umka dataset. A connected database does not mean
that ground monitoring has started.

## Delivered contract

`public.monitoring_regions` contains:

| Column | Type | Meaning |
| --- | --- | --- |
| `id` | `text`, primary key | Stable lowercase identifier, currently `umka` |
| `name` | `text`, required | `Umka` |
| `country` | `text`, required | `Serbia` |
| `asset_focus` | `text`, required | `State Road 26` |
| `created_at` | `timestamptz`, required, default `now()` | Catalog row creation time |

Names must be nonempty after trimming. The identifier accepts lowercase letters,
digits, and single hyphens between segments. The migration seeds only the
agreed pilot identity; `created_at` must never be shown as an observation date.

RLS is enabled. Public and signed-in website visitors can read the pilot catalog,
and neither role can write it. There are no account screens, private data,
measurement tables, or PostGIS geometry in this increment.

## Files and setup

- Schema, grants, RLS policy, and required pilot row:
  `supabase/migrations/20261209140518_create_monitoring_regions.sql`.
- Behavioral permissions check: `supabase/tests/monitoring_regions.sql`.
- Cloud SQL Editor and local CLI steps: [Supabase README](../../supabase/README.md).

Applying the migration is a separate environment operation. Commit the SQL with
the feature so a fresh project can be reproduced. No cloud account, project,
or database has to be created merely to review these files.

On 9 December 2026, the migration was also applied to the team's existing
`deformguard` Supabase project. Future environments should apply it once; the
existing project should not rerun the CREATE TABLE statement.

## Acceptance checks

1. Apply the migration to a fresh Supabase database.
2. Run the permissions check as the database owner. It must complete without
   errors and leave the database unchanged.
3. Read the table using the publishable key. Expect the Umka catalog row.
4. Attempt an insert, update, or delete using that key. Expect permission denial.
5. With valid website environment variables, verify the website shows the
   database catalog and still labels measurements as unavailable.
6. With missing credentials, a wrong key, or a missing table, verify the website
   shows an honest setup/error state rather than invented observations.

## Verification performed

On 9 December 2026, the migration and permissions script both passed in an
isolated PostgreSQL 14.13 instance with `anon` and `authenticated` roles. Both
roles could read Umka and were denied INSERT, UPDATE, and DELETE; the script also
checked that neither role had other table write privileges. The temporary server
was stopped after the test. This checks SQL behavior, not hosted Supabase Data
API connectivity; run the acceptance checks against the selected project too.

## Follow-up

Before adding measurement tables, agree on a real sample's source, licence,
orbit/track, reference point and date, LOS units and sign convention, timestamps,
measurement quality, and missing-data rules. Keep ascending and descending
histories separate. Add geometries and spatial indexes once the source geometry
is known. Add private tables with their own access policies when accounts or
inspection records are introduced; do not copy this catalog's public-read policy.

Suggested commit: `feat(db): add read-only Umka pilot catalog`.
