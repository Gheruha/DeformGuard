# DeformGuard

**Live:** [deformguard.vercel.app](https://deformguard.vercel.app) ·
[Pilot workspace](https://deformguard.vercel.app/dashboard)

DeformGuard is an inspection-planning pilot for ground movement around State
Road 26 in Umka, Serbia. The intended workflow is to select a road section,
understand why it was flagged, and inspect its dated displacement history and
measurement quality before deciding on a field visit.

This first increment provides a Next.js website, a pilot workspace, and a real
read-only connection to the Supabase pilot catalog. **No validated measurements
have been imported.** Maps, time series, and inspection rankings are pending;
the workspace labels this as “Insufficient data.”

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
this release; authentication and file storage are planned capabilities, not
implemented features. See [the architecture decision](docs/architecture.md).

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

## Test the first feature

```bash
npm run check
npm run build
```

`check` runs linting, TypeScript checking, catalog connection tests, and download failure tests.
Route types are generated first so the check also works without a prior build.
`build` verifies the production Next.js build. To test that build locally, use
`npm start` after stopping the dev server on the same port.

Then verify these behaviors in your browser:

1. `/` opens and “Explore the pilot” takes you to `/dashboard`.
2. The dashboard identifies Umka and State Road 26. With valid configuration,
   the setup panel says “Catalog connected.”
3. “Insufficient data,” unavailable observation dates, and “Not assessed”
   priorities remain visible even when the catalog is connected.
4. “Refresh connection” updates the connection state. Check narrow/mobile widths
   and keyboard navigation as well as a desktop window.
5. In a separate local environment, unset both Supabase values and restart:
   the page remains usable with “Awaiting connection.” An invalid key produces
   “Connection unavailable,” never fabricated data.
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
| `/api/readiness` | HTTP 200 only after reading the Umka catalog row; otherwise HTTP 503 |

Readiness always includes `"measurements":"not_configured"` in this increment.
It checks the pilot catalog, not scientific data readiness. Database permission
checks are documented in [Supabase README](supabase/README.md).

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
automatic Git deployments are not connected yet. See the
[deployment record](docs/deployment.md) for verified results and the Git handoff.

The build and dev scripts select Webpack explicitly. The initial Turbopack
build could not start its worker port in this development environment; the
Webpack production build passes locally and on Vercel.

## Working together

The foundation is committed as `8039dcb` on `feat/project-foundation`. The plan is committed as `faa5abd`; data acquisition work is on
`feat/data-feasibility`. See [CONTRIBUTING.md](CONTRIBUTING.md) for
branch conventions, commit guidance, and the feature-documentation checklist.
Implementation notes:

- [001: Web foundation](docs/features/001-web-foundation.md)
- [002: Supabase pilot catalog](docs/features/002-supabase-foundation.md)
- [003: Dark mode and UI refinement](docs/features/003-theme-and-ui.md)
- [004: Reproducible Umka data acquisition](docs/features/004-data-feasibility.md)
- [Architecture and repository assessment](docs/architecture.md)
- [Next milestones](docs/roadmap.md)
- [Research: problem, sources, and scientific limits](docs/research/problem-and-data.md)
- [Build plan: scope, data gates, branches, commits, tests, and demo delivery](docs/implementation-plan.md)

A small real regional sample near Umka has been extracted for research. It has
not passed the publication checks or been imported into the website. Run
`npm run data:probe` for source metadata; follow feature 004 for the Python
extractor, scientific limits, and saved evidence.

Official references: [Next.js deployment](https://nextjs.org/docs/app/getting-started/deploying),
[shadcn/ui with Next.js](https://ui.shadcn.com/docs/installation/next),
[Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys),
and [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs).
