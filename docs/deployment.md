# First production deployment

Verified on 9 December 2026.

- Website: https://deformguard.vercel.app
- Workspace: https://deformguard.vercel.app/dashboard
- Vercel project: `deformguard`, under `gheruha's projects`.
- Supabase project: `deformguard`, project ref `dkaewxyivedrhxylqoel`.
- Vercel runtime: Node 24, Next.js preset, functions in Dublin (`dub1`).
- Database region: EU West (Ireland).

Both Supabase environment variables are configured for Vercel Production,
Preview, and Development. The app uses the modern publishable key with a public
read-only catalog policy. No privileged database key is required.

Production domains are public; preview/deployment URLs retain Vercel's standard
authentication protection. Share the website URL above for the demo.

## Verification

The Vercel production build reached `READY`. An unauthenticated browser opened
the home page and dashboard, and the dashboard showed **Catalog connected**.
The same dashboard still showed **Insufficient data**, as intended.

- Lint and TypeScript checks passed.
- Five catalog-query tests passed, including absent/invalid configuration,
  successful reads, missing rows, denied requests, malformed data, and network failures.
- Checks also passed in a source copy without environment variables or generated
  Next.js types (reusing the installed dependencies).
- The Webpack production build passed locally and on Vercel.
- Home/dashboard navigation, narrow layouts, heading structure, and connection
  refresh were inspected in the browser.
- SQL permission tests passed locally and against the hosted Supabase project.
  Anonymous and authenticated reads succeed; their writes are denied.
- The public health and readiness endpoints respond successfully. Readiness is
  `catalog: connected`, `measurements: not_configured`.

Local checks used the installed Node 25 runtime; the hosted production build
uses the configured Node 24 runtime. Use Node 24 for future team development.

## Theme update — 9 December 2026

Production deployment `dpl_EU16wkWM35i1yFXjk3pvyNrnpqvw` reached `READY` and is
served at the same website URL. It adds saved Light/Dark/System preferences,
shared shadcn UI states, and Lucide icons while preserving the original layout.
See [feature 003](features/003-theme-and-ui.md) for implementation and local
verification details.

The public browser check confirmed the theme menu changes the palette and that
dark mode persists during navigation to the dashboard. No console warnings or
errors were reported. Home, dashboard, health, and readiness returned HTTP 200;
the dashboard still reported Catalog connected and Insufficient data.

## Git and migration handoff

The deployment used a source snapshot through Vercel, not a Git-triggered build.
The source was uncommitted at deployment time. The foundation has since been
committed as `8039dcb` on `feat/project-foundation`. Planning documentation is
being developed on `docs/research-plan`; see
[CONTRIBUTING.md](../CONTRIBUTING.md) for the current Git workflow.

The foundation branch now tracks its remote. Review it in a PR against
`master`. Connect the existing Vercel project to `Gheruha/DeformGuard`, with the
repository root as the application root. Confirm `master` is the production
branch. Merge after preview checks pass so future feature branches receive
preview deployments and merges update production. Do not deploy the old
`master` contents before the frontend is merged.

The hosted migration has version `20261209140518`; the checked-in filename
matches it. The initial migration is already applied to the current project.
Do not rerun its SQL or reset that database to test an error screen. New schema
changes should get new migration files.

## Current limit

This verifies web hosting and catalog persistence, not scientific monitoring.
There are no imported radar observations, map layers, rankings, user accounts,
or operational alerts yet. The Python server was preserved without changes.
