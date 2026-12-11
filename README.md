# DeformGuard

**Live:** [deformguard.vercel.app](https://deformguard.vercel.app) ·
[Pilot workspace](https://deformguard.vercel.app/dashboard)

DeformGuard is an inspection-planning pilot for ground movement around State
Road 26 in Umka, Serbia. The intended workflow is to select a road section,
understand why it was flagged, and inspect its dated displacement history and
measurement quality before deciding on a field visit.

The Next.js website and pilot catalog are live. A reviewed regional historical
archive is now published in Supabase: nine native cells, 356 dates, and 3,204
records. The live archive explorer connects native cell footprints to dated charts,
exact-value tables, quality fields and source attribution. The archive does not
support road-level rankings or safety assessments. Historical cutoffs and traceable
CSV/printable briefings are implemented. This branch adds a shared-period comparison
of exploratory regional trends and analyst notes in exports; see
[feature 008](docs/features/008-regional-comparison.md) for checks and limitations.
This branch adds private saved investigation cases with an immutable evidence
snapshot, editable questions/actions, workflow status and case exports. See
[feature 009](docs/features/009-investigation-workflow.md) for account setup and
acceptance checks. The deployment record identifies the current hosted version.

The first recent-update check is implemented on `feat/licsar-update`. The two
public LiCSAR frames covering the Umka search point still end in February/May
2024 as checked on 11 December 2026. Run `npm run data:licsar` to refresh the
availability report; exit code 2 means inputs are blocked or the check failed.
No recent displacement update has been produced. See
[feature 011](docs/features/011-licsar-update.md) for the evidence and next data dependency.
Raw Sentinel-1 SLC imagery is available in 2025–2026. A separate one-pair
processing trial on `feat/sentinel-raw-update` successfully produced a real
8–20 November 2026 interferogram. Its raster has been inspected, while scientific
validation and a displacement time series remain pending; see
[feature 012](docs/features/012-sentinel-raw-update.md). Run `npm run data:sentinel`
for the catalog check. This does not publish or extend the historical series.

## Stack and repository

| Location | Role |
| --- | --- |
| `app/` | Next.js 16 App Router pages and HTTP endpoints |
| `components/` | Shared components, including generated shadcn/ui primitives |
| `lib/` | Typed Supabase catalog query and application data boundary |
| `supabase/` | Versioned schema migration, pilot configuration, permission tests |
| `tests/` | Data-connection and bounded-download behavior tests |
| `scripts/data/` | Reproducible source checks and bounded research-sample extraction |
| `server/` | Existing Python FastAPI contract skeleton; deferred and not used by this website |
| `docs/` | Architecture, roadmap, and documentation for each feature |

The frontend uses TypeScript, React 19, Tailwind CSS 4, and shadcn/ui. Vercel
hosts the Next.js application. Supabase provides the PostgreSQL database for
this release. This branch adds email/password authentication for private cases;
file storage remains a planned capability. See [the architecture decision](docs/architecture.md).

## Run locally

Use Node.js 24 (`.nvmrc`) and npm. From the repository root:

```bash
nvm use
npm ci
# For a fresh clone only; preserve an existing configured .env.local.
test -f .env.local || cp .env.example .env.local
npm run dev
```

If you do not use nvm, select Node 24 with your usual version manager. Open
[localhost:3000](http://localhost:3000). The site also runs with blank environment
values and shows an explicit pending-connection state.

To connect Supabase, set these values in `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Use the project's publishable key from its Connect dialog. This application
accepts modern `sb_publishable_` keys only. Never put a secret key, database
password, or `service_role` key in a `NEXT_PUBLIC_` variable. Restart the dev
server after changing environment variables. `.env.local` is ignored by Git.

The pilot migration was applied to the team's existing `deformguard` Supabase
project on 9 December 2026. For a new environment, follow the
[Supabase setup guide](supabase/README.md); do not rerun an already-applied
migration against the existing table.

## Test the application

```bash
npm run check
npm run build
```

`check` runs linting, TypeScript checking, and the connection, download, release-integrity, observation-query, archive-display, evidence-export, regional-trend and concurrent-loader tests.
Route types are generated first so the check also works without a prior build.
Copied generated files such as `.next/types/routes.d 2.ts` are excluded from
TypeScript; canonical generated files and application code remain checked.
`build` verifies the production Next.js build. To test that build locally, use
`npm start` after stopping the dev server on the same port.

Then verify these behaviors in your browser:

1. `/` opens and “Explore the pilot” takes you to `/dashboard`.
2. The dashboard identifies Umka and State Road 26, with nine native cells and
   a historical acquisition window of 2016–2024.
3. The default trailing year shows nine estimates. Cell 05 has 31 finite values
   and a −16.11 mm/year exploratory LOS trend. Selecting Archive through cutoff
   restores its 347 finite and nine missing values. See
   [feature 008](docs/features/008-regional-comparison.md) for comparison, note and export checks.
4. Open Table, page through dates, and return to Chart. Missing values remain
   missing and zero remains a valid observation. See [feature 006](docs/features/006-map-history.md).
5. In a separate local environment, unset both Supabase values and restart:
   the page remains usable with an explicit unavailable archive state. An invalid
   key must never produce fabricated data.
6. Switch the header theme between Light, Dark, and System. Confirm the choice
   persists across pages and reloads; System should follow the OS appearance.
   Check keyboard menu navigation and dark-mode readability on a phone-sized
   viewport. See [the full theme checks](docs/features/003-theme-and-ui.md).

HTTP checks:

```bash
curl -i http://localhost:3000/api/health
curl -i http://localhost:3000/api/readiness
```

| Endpoint | Expected result |
| --- | --- |
| `/api/health` | HTTP 200: the web process responds |
| `/api/readiness` | HTTP 200 only when the catalog and published archive are readable; otherwise HTTP 503 |
| `/api/observations` | Latest published dataset and eligible native cells |
| `/api/observations/history?dataset=ID&cell=r76c206` | Complete history for a pinned dataset and cell |

Readiness reports archive access independently of catalog connectivity. A `ready`
archive is historical provider data, not a current road safety assessment.
See [feature 005](docs/features/005-observation-import.md) for reproduction,
API checks, isolated database tests and the deployment boundary.

## Vercel setup

Use the repository root (`.`), the Next.js framework preset, Node.js 24,
`npm ci` for installation, and `npm run build` for the build command. Set both
Supabase variables above in the relevant Vercel Preview and Production
environments before deploying. Redeploy after changing them.

The Python `server/` is not required for this deployment. A future processing
service or batch job will have its own hosting decision. After deployment,
repeat the browser and HTTP checks against the deployed URL.

The first production deployment is live and its catalog read was verified on
9 December 2026. It was deployed directly from local source through Vercel;
Git integration now runs preview builds for pull requests. See the
[deployment record](docs/deployment.md) for verified results and the Git handoff.

The build and dev scripts select Webpack explicitly. The initial Turbopack
build could not start its worker port in this development environment; the
Webpack production build passes locally and on Vercel.

## Working together

The foundation is committed as `8039dcb` and the plan as `faa5abd`. Observation
import is committed as `f7a69dd`. The archive explorer is on `feat/map-history`,
based on that commit. Evidence export work is on `feat/evidence-export`, based
on the map/history deployment fix `da15e23` and committed as `28cd239`.
Regional comparison is committed as `496e1a2`. Saved cases and the timestamp fix
are merged into `master` as `2804299`. Demo checks and handover materials are on
`chore/demo-release`, based on that production merge. See [CONTRIBUTING.md](CONTRIBUTING.md) for
branch conventions, commit guidance, and the feature-documentation checklist.
The LiCSAR availability audit is on `feat/licsar-update`, based on demo release
commit `695fbfc`.
It is committed as `c3c2b77`; `feat/sentinel-raw-update` starts from that commit.
Implementation notes:

- [001: Web foundation](docs/features/001-web-foundation.md)
- [002: Supabase pilot catalog](docs/features/002-supabase-foundation.md)
- [003: Dark mode and UI refinement](docs/features/003-theme-and-ui.md)
- [004: Reproducible Umka data acquisition](docs/features/004-data-feasibility.md)
- [005: Validated import and observation API](docs/features/005-observation-import.md)
- [006: Native-cell map and displacement history](docs/features/006-map-history.md)
- [007: Historical cutoffs and evidence exports](docs/features/007-evidence-export.md)
- [008: Regional trends and investigation notes](docs/features/008-regional-comparison.md)
- [009: Private saved investigations](docs/features/009-investigation-workflow.md)
- [010: Demo verification and handover](docs/features/010-demo-release.md)
- [011: LiCSAR availability and recent-update blocker](docs/features/011-licsar-update.md)
- [012: Raw Sentinel-1 availability and processing trial](docs/features/012-sentinel-raw-update.md)
- [013: Pilot accounts, private reports and recent-radar preview](docs/features/013-pilot-accounts.md)
- [Demo walkthrough and submission checklist](docs/demo/walkthrough.md)
- [Five-minute pitch](docs/demo/pitch.md)
- [SWOT, PESTEL and Business Model Canvas](docs/demo/business-model.md)
- [Architecture and repository assessment](docs/architecture.md)
- [Next milestones](docs/roadmap.md)
- [Research: problem, sources, and scientific limits](docs/research/problem-and-data.md)
- [Build plan: scope, data gates, branches, commits, tests, and demo delivery](docs/implementation-plan.md)

Before a rehearsal, run `npm run demo:check -- --url https://deformguard.vercel.app`.
On the account-enabled release, this checks public routes and verifies that the
pilot and its APIs reject signed-out access. `--authenticated` checks all nine
reviewed histories using a private session cookie from the environment. See
[feature 013](docs/features/013-pilot-accounts.md) for deployment order, account
setup and manual acceptance. Exit code 1 means the requested check failed.

The regional release passed the source-convention, mask and geometry review
for historical archive display. It preserves missing values and the original
reference. Follow feature 005 for its import and API; the feasibility snapshot
remains unchanged as the original research record.

Official references: [Next.js deployment](https://nextjs.org/docs/app/getting-started/deploying),
[shadcn/ui with Next.js](https://ui.shadcn.com/docs/installation/next),
[Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys),
and [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs).
