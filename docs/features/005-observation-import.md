# 005 — Validated observation import and read API

Branch: `feat/observation-import`, based on `b5864ec`.
Completed 9 December 2026. The feature converts the feasibility sample into a
versioned regional archive, imports it atomically, and exposes approved cells
and complete histories through read-only endpoints.

## What now works

The normalizer verifies the original CSV checksum, dates, duplicates, cell
identity, finite counts, missing-value flags, and the companion raster's pinned
checksum. It verifies EPSG:4326 PixelIsArea geometry against HDF5 cell centers,
then derives native cell bounds. The source mask admits all nine sample cells.

The release has 3,204 records across 356 dates, including 90 explicit nulls.
Nothing is interpolated, zero-filled, smoothed or converted into a risk score.
See [the release and source review](../../data/releases/umka-regional-v1/README.md)
for the scientific interpretation and attribution.

Three tables store dataset provenance, native measurement cells, and dated
observations. `stage_observation_dataset` inserts a complete dataset in one
transaction. Identical retries return the same ID; conflicting content under
that ID is rejected. Constraint failures leave no partial dataset. Publication
is a separate transaction requiring a review bound to the exact content hash.
Old published versions remain readable by ID, so a failed replacement cannot
break an existing selection. The catalog chooses the latest published version.

Anonymous and signed-in website clients can read only published datasets and
mask-eligible histories. They cannot import, publish, or write any table. Both
RPC functions use SECURITY INVOKER, with execution restricted to trusted
service/admin roles. No secret key is used by the website or returned in errors.
The migration also removes unnecessary public execute grants on the hosted
`rls_auto_enable` event-trigger helper when that helper exists.

## Run and reproduce

Use the existing Node 24 setup and Python 3.12 environment from feature 004:

```bash
.venv/bin/python scripts/data/normalize_sample.py --fetch-mask
```

This produces ignored `data/normalized/umka-regional-v1.json`. The reviewed,
committed release is separate; regeneration never silently replaces it.
Source changes or a checksum mismatch require review, not updating an expected
hash merely to force a pass.

The Supabase migration was generated with CLI 3.5.0 and applied to the existing
DeformGuard project. For a fresh project, apply migrations in filename order.
Do not rerun CREATE TABLE statements on the already-migrated hosted project.
No database reset is part of this workflow.

For an operator importing the committed release into another configured project,
set `SUPABASE_SECRET_KEY` in an ignored local environment or secret manager.
It must never have a `NEXT_PUBLIC_` prefix. The script reads `.env.local` and
uses `NEXT_PUBLIC_SUPABASE_URL` to select the project:

```bash
npm run data:import
# Separate, explicit publication of the reviewed release:
npm run data:import -- --publish
```

The script verifies the release file against its review before making a request.
The SQL function rechecks the content fingerprint at publication. Source-file,
release-file, HTTP-range and database-content checksums have distinct meanings.
A raw Python JSON dump may preserve different numeric formatting from Node;
use the provided importer and release test when reproducing the database hash.
The initial hosted import used the connected database tool with the same Node
serialization; no new secret was stored locally.

## API contract

| Endpoint | Behavior |
| --- | --- |
| `GET /api/observations` | Latest published Umka dataset, source manifest, review and eligible cell bounds |
| `GET /api/observations/history?dataset=ID&cell=r76c206` | A history pinned to that dataset version; nulls preserved, dates ordered |
| `GET /api/readiness` | Reports catalog and archive readiness independently; 200 only when both are ready |

Responses are uncached. Empty catalog returns `{status:"empty"}`; missing
configuration or database errors return 503 without private diagnostics.
Invalid history identifiers return 400, an unpublished/unknown selection 404.
History reads paginate beyond the Data API's default row limit and reject
truncated or inconsistent series. They do not fall back to repository fixtures.

This branch supplies the backend and API. Map/chart components are the next
feature. The existing Vercel frontend has not been redeployed with these routes;
its earlier empty-state UI remains until the archive explorer is integrated.

## Tests

```bash
npm run check
.venv/bin/python -m unittest discover -s scripts/data -p 'test_*.py'
PG_BIN=/opt/homebrew/opt/postgresql@16/bin bash scripts/test-database.sh
npm run build
```

For other installations, set `PG_BIN` to the PostgreSQL binary directory or
make `pg_config` available. The script creates an isolated socket-only database,
applies all migrations, tests permissions/rollback/retries, imports and publishes
the real release, verifies anonymous counts, then removes the disposable instance.
It never reads Supabase credentials or writes test fixtures to production.

Test coverage includes malformed dates, corrupt samples, unknown cells,
nonfinite values, altered approvals, atomic rollback, duplicate imports,
publication without a review, masked-cell visibility, denied public writes,
missing data, pinned dataset selections, and 1,001-row pagination.

To inspect the API locally after building:

```bash
npm start -- --port 3011
curl http://localhost:3011/api/observations
curl 'http://localhost:3011/api/observations/history?dataset=umka-regional-6a65255ab4511e1f5ce6&cell=r76c206'
curl http://localhost:3011/api/readiness
```

Expect nine cells, 356 history records for the selected cell (nine null values),
and archive status `ready`. This is a historical archive, not current monitoring.

## Verification record

- Lint, TypeScript, 11 JavaScript tests and 8 Python tests pass.
- Both SQL test suites and real-release retry/publication checks pass on isolated PostgreSQL 16.
- Hosted PostgreSQL 17 migration, import and publication succeeded.
- Public-key reads return nine cells and the full 356-date selected history.
- Hosted security and performance advisors return no findings after the migration.
- Production Next.js build passes. Against the local production server, catalog/history/readiness returned 200, an unknown cell returned 404, and malformed identifiers returned 400. Every response used `Cache-Control: no-store`; the selected history retained all 356 dates and nine nulls.

## Commit

```bash
git add .gitignore README.md package.json app/api lib/pilot-query.ts \
  lib/observation-query.ts lib/supabase/database.types.ts \
  scripts/data/import.ts scripts/data/normalize_sample.py \
  scripts/data/release-test-sql.mjs scripts/data/test_normalize.py \
  scripts/test-database.sh data/releases/umka-regional-v1 \
  supabase/README.md supabase/migrations/20261209164454_create_observation_datasets.sql \
  supabase/tests/observation_import.sql tests/observation-query.test.ts \
  tests/release-import.test.ts docs/features/005-observation-import.md
git diff --cached --stat
git diff --cached --check
git commit -m "feat(data): import reviewed regional observations and expose read API"
```
