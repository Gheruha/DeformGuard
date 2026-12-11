# Delivery roadmap

Updated 11 December 2026. Submission is **11 December** and Demo Day is
**12 December**, confirmed by the team. No teammate is preparing data.

The detailed working plan is [implementation-plan.md](implementation-plan.md).
The research and source-access evidence are in
[problem-and-data.md](research/problem-and-data.md).

## Completed foundation

The website is live at [deformguard.vercel.app](https://deformguard.vercel.app).
The Next.js/TypeScript application uses shadcn/ui, Lucide, and saved light/dark
themes. Its Supabase pilot catalog connection, public read permissions, health
endpoints, tests, and deployed behaviour have been verified. The foundation is
committed as `8039dcb` on `feat/project-foundation`.

The source feasibility and reviewed import are complete. Supabase now holds
nine native regional cells and 3,204 dated records, preserving 90 missing values.
The map/history explorer connects those observations to their footprints,
quality fields, exact dates and attribution. See features 004–006. The existing
Python server remains an unused contract skeleton.

## Next: rehearsal and submission

Completed branches: `feat/data-feasibility`, `feat/observation-import`, and
`feat/map-history`. Historical cutoff filtering and CSV/printable briefing
exports are committed as `28cd239` on `feat/evidence-export`.
Regional trend comparison and selection-scoped analyst notes are implemented on
`feat/regional-comparison`, based on that commit. See
[feature 008](features/008-regional-comparison.md) for verification and the
remaining preview/download acceptance checks.

Saved cases and the timestamp fix are merged into production as `2804299`, with
private-table migrations already applied. Authenticated browser acceptance
passed locally against the hosted database; see [feature 009](features/009-investigation-workflow.md)
for exact checks and remaining manual export/email verification.

1. **`feat/inspection-baseline`, deferred:** add robust trends and explainable
   screening only if spatial support, temporal coverage, and calibration pass.
2. **`chore/demo-release`, in progress:** public release checker, timed walkthrough,
   five-minute pitch content, SWOT/PESTEL and business canvas are prepared. See
   [feature 010](features/010-demo-release.md). Final production rehearsal,
   downloaded-file/print checks, email redirects, slide assembly, recording and
   organizer submission remain.

The regional archive does not pass the asset-attribution/calibration gate, so
rankings remain deferred. The regional comparison adds exploratory, explicitly
limited trends without claiming asset screening. Demo release preparation follows
its review and preview verification.
Demo materials do not constitute a recorded video or a submitted presentation. Estimates, dependencies,
commit messages, and acceptance tests are in the detailed plan.

## Scope decisions driven by research

EGMS does not currently list Serbia in its coverage. A FLATSIM Balkan candidate
intersects the search region but is marked private and has a resolution value
that still needs product-level interpretation. The public CEDA processed release
is 1 km resolution. Neither catalogue coverage nor a coarse regional cell
justifies short road-section/building rankings. A finer LiCSAR route requires
its own access, inversion, and quality checks. The CEDA archive sample passed the review for regional historical display;
it does not pass a road-section measurement or ranking gate.

The target remains local inspection evidence. The immediate release is a regional historical evidence explorer, matching
the acquired data’s native support. Unsupported assets remain unassessed. If no real Umka series passes,
show the acquisition limitation; any separate example retains its actual
geography and never substitutes fictional Umka observations.

## Deadline cuts

- **9 December:** resolve the data gate and start the accepted import path.
- **10 December:** complete the real map/chart path or select the acquisition-
  limited fallback; freeze features by the evening.
- **11 December:** verification, recording, evidence corrections, and submission.
- **12 December:** demonstrate the frozen release, with a recorded backup.

Drop rankings and ML before sacrificing source integrity or a working evidence
path. Raw SLC processing, operational alerts and team collaboration are later work. Private analyst
accounts and saved case notes are now implemented and browser-tested. A retrospective archive view does not prove prospective warning
performance.

## After the demonstration

The first recent-update investigation is on `feat/licsar-update`, based on
`695fbfc`. Its repeatable LiCSAR audit found no recent interferograms in either
public frame covering the approximate Umka point: ascending ends 27 February
2024 and descending ends 20 May 2024. The 180-day trial window has zero pairs.
LiCSBAS source is pinned and inspected, but processing has not run. See
[feature 011](features/011-licsar-update.md) for the checked source receipts,
acceptance gates and remaining work. A recent update now depends on provider
processing or a separate raw Sentinel-1 SLC pipeline; scheduling the existing
archive importer would not resolve this data gap.

The raw-SLC route has now passed the acquisition availability check: 232 scenes
cover the approximate Umka point in 2025–2026, with the latest on 8 December
2026. `feat/sentinel-raw-update` prepares and submits a single ascending S1C
burst pair from 8–20 November 2026 through the open-source SNAP/SNAPHU workflow
on Copernicus openEO. That trial finished in 1,115 seconds using 11 credits;
its downloaded raster covers Umka and has been inspected. Orbit provenance,
unit/mask conventions and unwrapping quality still require review before a
closure triangle and larger stack. See [feature 012](features/012-sentinel-raw-update.md) for
the exact sources, execution record and quality gates. The 2016–2024 archive
stays unchanged; a future 2025–2026 product will be a separate reviewed release.

Seek engineering review, obtain suitable local data and independent comparison
measurements, evaluate the baseline and ML honestly, and then add reliable
scheduled updates and inspection feedback. Measure cost and resolve commercial
data rights before a paid pilot. Every implemented feature needs its own
documentation and evidence of verification.
