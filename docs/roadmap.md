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

## Next: account acceptance and demo delivery

Completed branches: `feat/data-feasibility`, `feat/observation-import`, and
`feat/map-history`. Historical cutoff filtering and CSV/printable briefing
exports are committed as `28cd239` on `feat/evidence-export`.
Regional trend comparison and selection-scoped analyst notes are implemented on
`feat/regional-comparison`, based on that commit. See
[feature 008](features/008-regional-comparison.md) for verification and the
remaining preview/download acceptance checks.

Saved cases are implemented on `feat/investigation-workflow`, with the private
table migrations already applied. First-account sign-in and the authenticated
browser walkthrough remain acceptance steps; see [feature 009](features/009-investigation-workflow.md).

1. **`feat/inspection-baseline`, deferred:** add robust trends and explainable
   screening only if spatial support, temporal coverage, and calibration pass.
2. **`chore/demo-release`:** verify the complete hosted flow, document limits,
   prepare the short video, pitch content, SWOT/PESTEL, and business canvas.

The regional archive does not pass the asset-attribution/calibration gate, so
rankings remain deferred. The regional comparison adds exploratory, explicitly
limited trends without claiming asset screening. Demo release preparation follows
its review and preview verification.
These remaining branches are planned, not completed features. Estimates, dependencies,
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
accounts and saved case notes are now implemented pending account acceptance. A retrospective archive view does not prove prospective warning
performance.

## After the demonstration

Seek engineering review, obtain suitable local data and independent comparison
measurements, evaluate the baseline and ML honestly, and then add reliable
scheduled updates and inspection feedback. Measure cost and resolve commercial
data rights before a paid pilot. Every implemented feature needs its own
documentation and evidence of verification.
