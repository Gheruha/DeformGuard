# Architecture and initial repository assessment

## Decision

Use Next.js, TypeScript, and shadcn/ui for the application, deployed on Vercel.
Use Supabase as the managed database foundation. Retain the existing Python
server for possible scientific processing and geospatial API work after the
first dataset is understood. The first website does not depend on that server.

The [implementation plan](implementation-plan.md) now defines the proposed
versioned-data pipeline and evidence UI. Its architecture is planned, not yet
implemented. [Source research](research/problem-and-data.md) makes native
resolution and actual Umka pixel validity explicit gates: regional products
must not be presented as precise road-section or building measurements.

Supabase and FastAPI solve different parts of the eventual system. Supabase
provides PostgreSQL and can supply authentication and object storage. FastAPI is
a way to expose Python application logic over HTTP. Adding Supabase would not
replace a working satellite-processing pipeline here: no such pipeline exists
in the repository yet.

## What was in the repository

At the initial review, `server/` contained a small FastAPI contract skeleton.
Its endpoints describe health, regions, date ranges, data freshness, velocity
points, time series, alerts, buildings, roads, and coverage. Services return
empty lists, null dates/URLs, or zero counts. Point/alert detail routes return
404. There was no frontend, database integration, authentication, satellite
processing, or imported dataset.

The skeleton is useful as a proposed contract and a place for later Python work.
It is not a functioning monitoring backend. Its health response means the
process is alive, not that any measurements are available.

Review items to resolve before using it with data include the velocity-series
endpoint's displacement field, query/date validation, unrestricted development
CORS, and the debug echo endpoint. Those changes are deferred so the first
release can focus on the requested website and Supabase connection.

## Account-enabled pilot (feature 013)

The landing page and region identity are public. The pilot, observations,
readiness details, research image and private reports require a verified account.
Next.js verifies cookie sessions through Supabase Auth and forwards the user's
access token to observation reads. Published-data and mask filters remain in RLS;
the new migration additionally denies anonymous observation reads. Reports retain
their existing owner policies and immutable snapshots.

The November 2026 pair is a protected coherence preview, separate from the
reviewed displacement archive. Raw radar processing remains a batch workflow,
not a Vercel request. See [feature 013](features/013-pilot-accounts.md) for the
pending deployment order and the actual verification boundaries.

## Foundation request path (historical record)

```mermaid
flowchart LR
    Browser[Browser] --> Web[Next.js on Vercel]
    Web --> SDK[Typed catalog query]
    SDK --> API[Supabase Data API]
    API --> DB[(PostgreSQL pilot catalog)]
    Python[Existing FastAPI skeleton - deferred]
```

The dashboard reads only `public.monitoring_regions`, selecting the Umka row.
The query uses a publishable key and a six-second timeout, disables persistent
auth sessions, and requests uncached data. It validates the returned row before
claiming a connection. There is no user-authentication flow in this release.

The catalog is intentionally public. SQL privileges and an RLS SELECT policy
allow anonymous and authenticated reads, while writes from both roles are
revoked. It contains project identity, not scientific data. The row's creation
time is never an observation date.

## Connection status and measurement status

| Catalog status | Meaning |
| --- | --- |
| `not_configured` | Both Supabase configuration values are absent |
| `unavailable` | Configuration is incomplete/invalid, the query failed, or the row is invalid |
| `empty` | The query succeeded but the Umka row was absent |
| `connected` | The expected Umka row was successfully read |

The website can display static pilot context from the brief when the catalog is
unavailable, but labels the connection state explicitly. This fallback does not
invent measurement data.

`GET /api/health` always returns HTTP 200 while the handler runs.
`GET /api/readiness` returns HTTP 200 for a connected catalog and 503 otherwise.
Both avoid cached status responses. Readiness reports
`measurements: "not_configured"` in every case for this milestone. Map, chart,
and inspection-list panels are honest empty states.

## Later processing boundary

Start with one reviewed, processed InSAR dataset. Keep import/quality validation
in a reproducible batch step. Use PostgreSQL for structured histories and
metadata; evaluate PostGIS when real geometries and spatial-query requirements
are known. Use object storage for larger source products where appropriate.

Python can calculate quality checks, elapsed-time slopes, baseline flags, and
later model scores. It need not become another CRUD layer for the catalog. If
the frontend needs a geospatial API that benefits from Python, implement and
test that contract in `server/`. Otherwise a batch job can write approved results
to the shared database for Next.js to read.

Expensive SNAP/StaMPS processing should have its own batch-compute plan. Choose
its deployment after measuring the real workload. Do not put an assumed live
processing system into the first website release.

## Product constraints carried into the design

- Pilot: Umka, Serbia, with State Road 26 as the infrastructure focus.
- Initial target: a historical replay of real, dated observations.
- Preserve orbit/track, reference, LOS units, observation dates, quality, and gaps.
- Rank for human inspection only when the evidence supports an explanation.
- Keep missing/insufficient evidence distinct from a stable or low-priority area.
- Compare the interpretable rule with ML on held-out dates; ship ML only if the
  comparison supports it.

## Sources and interpretation

The `DeformGuard.pdf` brief defines the intended product in its solution,
method, and work-plan sections. Presentation preparation and the business
pitch are separate deliverables.

The agreed pilot is Umka, with radar line-of-sight limitations made visible in
the interface. The selected application stack is Next.js, TypeScript, shadcn/ui,
Supabase, and Vercel. The first delivery priority is the website and database
connection. No processed dataset was ready when this work began.

Technical references:
[Next.js deployment](https://nextjs.org/docs/app/getting-started/deploying),
[Supabase PostgreSQL](https://supabase.com/docs/guides/database/overview),
[RLS](https://supabase.com/docs/guides/database/postgres/row-level-security),
[API keys](https://supabase.com/docs/guides/getting-started/api-keys),
[shadcn/ui](https://ui.shadcn.com/docs/installation/next), and
[Vercel Next.js hosting](https://vercel.com/docs/frameworks/full-stack/nextjs).

## Saved investigation boundary (11 December 2026)

The investigation branch adds client-side Supabase Auth and private case reads/writes.
Next.js serves the page shells; the Data API verifies the JWT and Postgres RLS
enforces owner isolation. Public archive reads retain their existing unauthenticated
server path. No privileged key or new backend service is introduced.

A security-invoker database trigger captures eligible published source observations
when a case is inserted. Evidence and ownership are immutable; case fields use
column-restricted grants and revision-checked updates. Evidence has a versioned
method identifier and exports include the saved case revision. There is no shared
team model or full edit-history log in this release. See
[feature 009](features/009-investigation-workflow.md) for schema, Auth settings and checks.
