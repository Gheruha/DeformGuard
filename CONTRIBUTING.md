# Contributing to DeformGuard

## Branches and review

Use a focused branch for each reviewable feature. The initial implementation is
on `feat/project-foundation`, created from `master`. Keep `master` as the shared
integration branch and merge through a pull request after checking the feature.

Name branches by purpose: `feat/`, `fix/`, `docs/`, or `chore/`, followed by a
short description. Keep commit messages and project documentation focused on
the behavior and purpose of the change.

Examples for later work:

- `feat/validated-data-import`
- `feat/umka-map-timeseries`
- `feat/inspection-baseline`

Before starting, inspect `git status --short --branch` and preserve other team
members' uncommitted changes. Update from the remote before creating the next
feature branch. Avoid combining a new UI feature, unrelated server cleanup, and
scientific-model changes into the same review.

## Current baseline and next commits

Production `master` includes saved investigations and their timestamp fix at
merge `2804299`. Demo preparation is committed as `695fbfc` on
`chore/demo-release`. LiCSAR availability is committed as `c3c2b77`.
The raw Sentinel-1 trial is committed as `9741c85`. The account feature is on
`feat/pilot-accounts`, based on that commit, with suggested commit
`feat(auth): protect the pilot and add account reports`. Follow
[feature 013](docs/features/013-pilot-accounts.md) for its staged deployment and
account verification; the database restriction follows the web deployment.
See [the roadmap](docs/roadmap.md) for current status; the earlier implementation
plan records the research decisions and original sequencing.

Use `git diff --cached` before each commit. Stage named files or directories so
local environment files, deployment state, and unrelated work are not included.
Commit the package lockfile together with dependency changes.

`next-env.d.ts` and `.next/` are generated and ignored. `npm run typecheck`
generates route types before checking TypeScript, including in a fresh checkout.

## Required checks

From the repository root, using Node 24:

```bash
npm ci
npm run check
npm run build
npm run demo:check -- --url https://deformguard.vercel.app
git diff --check
```

For UI changes, follow the feature's manual acceptance checks at desktop and
mobile widths and with keyboard navigation. For database changes, apply the
migration to an isolated development database and run relevant permission tests.
Do not reset or modify the shared database merely to test an error screen; use a
local environment or test project.

Tests should verify user-visible behavior and meaningful failure cases. Keep
the connection checks independent of production credentials. Test actual hosted
connectivity separately after deploying.

## Document every feature

Add or update `docs/features/NNN-short-name.md` in the same change. Include:

- The user need and behavior delivered.
- Data sources, units, and assumptions that affect interpretation.
- Configuration, database migrations, or endpoint changes.
- Reproducible automated and manual checks with expected outcomes.
- Current limits and the next dependency or follow-up.

Update the root README if setup changes, and the architecture document if a
service boundary changes. A feature is ready for review when its behavior,
verification, and documentation agree.

## Data and access

Keep secrets in ignored local environment files or platform environment settings.
The website's public Supabase key allows reads of the published catalog and
archive. Signed-in users can access only their own cases through row-level
security and restricted column grants. Privileged import credentials remain
outside the application.

Do not add synthetic measurements to a screen labelled as a real observation.
Any future demo fixture must have a visible source/mode label. A missing or
rejected dataset stays “Insufficient data”; zero flags cannot establish safety.
Preserve provenance and licences with imported data.

## Pull requests

Describe the concrete behavior changed, explain relevant data assumptions, and
list the checks performed plus any remaining verification limits. Include a
screenshot for a visible UI change. Link the feature document. Keep deployment
and migration results separate from local test results so reviewers know what
was actually verified.
