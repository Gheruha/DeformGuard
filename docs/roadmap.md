# Delivery roadmap

Updated 9 December 2026. Submission is **11 December** and Demo Day is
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

No scientific observations, live map, displacement chart, inspection rankings,
or ML model have been delivered. The catalog connection is not measurement
availability. The existing Python server remains an unused contract skeleton.

## Next: source feasibility, then a real evidence view

1. **`feat/data-feasibility`:** spend at most two focused hours locating and
   inspecting the smallest usable real product. Record access, licence,
   coordinates, dates, native sampling, units/sign/reference, quality, and a
   checksum. A footprint or quicklook does not count as a usable time series.
2. **`feat/observation-import`:** normalize accepted observations and provenance,
   validate in staging, and publish an immutable dataset without exposing public
   writes or replacing the last good release on failure.
3. **`feat/map-history`:** show actual native points/cells and an accessible
   selection table linked to dated displacement values and quality information.
4. **`feat/evidence-export`:** add a retrospective date selection and traceable
   briefing/CSV export, subject to source terms.
5. **`feat/inspection-baseline`, conditional:** add robust trends and explainable
   screening only if spatial support, temporal coverage, and calibration pass.
6. **`chore/demo-release`:** verify the complete hosted flow, document limits,
   prepare the short video, pitch content, SWOT/PESTEL, and business canvas.

These are planned branches, not completed features. Estimates, dependencies,
commit messages, and acceptance tests are in the detailed plan.

## Scope decisions driven by research

EGMS does not currently list Serbia in its coverage. A FLATSIM Balkan candidate
intersects the search region but is marked private and has a resolution value
that still needs product-level interpretation. The public CEDA processed release
is 1 km resolution. Neither catalogue coverage nor a coarse regional cell
justifies short road-section/building rankings. A finer LiCSAR route requires
its own access, inversion, and quality checks. No reusable processed Umka sample
has yet passed those checks.

The target remains local inspection evidence. The immediate release can instead
be a regional historical evidence explorer if that is what the acquired data
supports. Unsupported assets remain unassessed. If no real Umka series passes,
show the acquisition limitation; any separate example retains its actual
geography and never substitutes fictional Umka observations.

## Deadline cuts

- **9 December:** resolve the data gate and start the accepted import path.
- **10 December:** complete the real map/chart path or select the acquisition-
  limited fallback; freeze features by the evening.
- **11 December:** verification, recording, evidence corrections, and submission.
- **12 December:** demonstrate the frozen release, with a recorded backup.

Drop rankings and ML before sacrificing source integrity or a working evidence
path. Raw SLC processing, operational alerts, accounts, and field-note storage
are later work. A retrospective archive view does not prove prospective warning
performance.

## After the demonstration

Seek engineering review, obtain suitable local data and independent comparison
measurements, evaluate the baseline and ML honestly, and then add reliable
scheduled updates and inspection feedback. Measure cost and resolve commercial
data rights before a paid pilot. Every implemented feature needs its own
documentation and evidence of verification.
