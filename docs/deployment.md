# Deployment record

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

Git integration is now connected to `Gheruha/DeformGuard`: PR #5 triggered a
preview build of `feat/map-history` at commit `7634d22`. Keep the repository root
as the application root and merge only after the preview check passes. The
earlier successful production deployments below used local source snapshots.

The hosted migration has version `20261209140518`; the checked-in filename
matches it. The initial migration is already applied to the current project.
Do not rerun its SQL or reset that database to test an error screen. New schema
changes should get new migration files.

## Archive explorer update — 9 December 2026

The `feat/map-history` source snapshot builds on observation-import commit
`f7a69dd`; feature 006 changes are not committed yet. It adds the native-cell map,
historical chart, exact-value table, provider quality and attribution, together
with feature 005's read API. Deployment uses the existing production environment
and Supabase public read permissions. No new migration or secret is involved.

Production deployment `dpl_MxyFUAHNnXQPqgLG6KmhTw9KSZcU` reached `READY`
and is served at https://deformguard.vercel.app. The Node 24 build took about
54 seconds. This is a source snapshot using the
[Vercel deployment API](https://vercel.com/docs/rest-api/deployments/create-a-new-deployment),
not a Git-triggered build.

Verified after deployment:

- Home, dashboard, health, readiness, catalog and selected history returned 200.
- The catalog returned nine cells. Cell 05 returned all 356 dates and nine nulls.
- Readiness confirmed the catalog and archive are available; API responses use
  `Cache-Control: no-store`.
- The public browser rendered the map and exact-value table, and keyboard
  dropdown/tab controls changed selection and view correctly.
- No browser warnings/errors were observed. The deployment's runtime error/fatal
  log query over the last 15 minutes returned no matching records.

## PR preview build fix — 9 December 2026

Deployment `dpl_GdVNomWa4m2JnbS9FZaNSoyFpK3U` failed TypeScript checking because
`lib/supabase/database.types.ts` was missing after Vercel's ignore filtering.
The file was committed, but the unanchored `supabase/` rule in `.vercelignore`
matched both the root tooling directory and the application directory.

The rule is now `/supabase/`: only root database tooling is excluded. Application
types remain in the deployment. Environment-file exclusions remain unchanged.
The earlier production snapshot explicitly included the types and therefore
did not exercise this Git-deployment failure. See the
[Vercel ignore documentation](https://vercel.com/docs/deployments/vercel-ignore).

Verification: the old rules exclude the application types; the corrected rules
retain them while still excluding root migrations and `.env.local`. A fresh
temporary copy of Git-tracked files, filtered with the corrected rules, passes
the Node 24 production build without environment files or existing build output
(reusing installed dependencies). Repository lint, TypeScript and all 13 tests
also pass. This fix remains local until committed and pushed; the failed PR
check requires a new Git-triggered build.

On `feat/map-history`:

```bash
git add .vercelignore README.md docs/deployment.md
git commit -m "fix(deploy): retain Supabase types in Vercel builds"
git push origin feat/map-history
```

Expect the new Vercel check to pass TypeScript and reach `READY`; open its preview
dashboard afterward. Retrying the old commit does not include this fix.

## Current limit

This is a regional historical archive, not live monitoring or an asset safety
assessment. Road rankings, user accounts, operational alerts and evidence export
are not implemented. Basemap availability depends on OpenStreetMap; archive
reads depend on Supabase. The Python server remains unchanged and unused.
