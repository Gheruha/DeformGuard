# Delivery roadmap

The brief targets submission on **11 December 2026** and Demo Day on
**12 December 2026** for selected projects. As of 9 December, the immediate
priority is the Next.js website on Vercel with a verified Supabase connection.
The original multiweek schedule is context; it does not mean those earlier
milestones have been completed.

## Current increment: web and database foundation

The repository now has the website, pilot workspace, catalog query, status
endpoints, migration, tests, and setup/feature documentation. The catalog
migration is applied to the existing Supabase project. The website is deployed
at [deformguard.vercel.app](https://deformguard.vercel.app), and the deployed
dashboard and readiness endpoint successfully read the pilot catalog. See the
[deployment verification](deployment.md).

This establishes infrastructure and a truthful interface. It does not complete
the brief's scientific demonstration. No processed observation dataset is
available in the repository yet.

## Next: one validated dataset

Obtain one usable processed Umka sample before expanding the UI. Record:

- Source/access link, licence, processing method, and product version.
- Measurement coordinates, coordinate reference system, and usable coverage.
- Acquisition dates, orbit direction and track, reference point/date, LOS units,
  and sign convention.
- Quality measures, missing values, gaps, and rejection rules.

Acceptance: a reproducible import validates these fields, stores original source
provenance, and rejects invalid records without overwriting the last valid data.
The frontend can identify the source and actual observation interval. Confirm
that the chosen licence permits the intended demonstration and later use.

Suggested branch: `feat/validated-data-import`.

## Then: map and displacement history

Render the actual measurement locations and the agreed road/asset overlays.
Select a point or road section to inspect dated LOS displacement in millimetres.
Show data quality and gaps, and keep ascending/descending histories separate.
Add source attribution for map and measurement data.

Acceptance: one real point can be traced from its map location to its stored
observations and chart; unsupported areas remain “Insufficient data.” Use the
source's actual spatial detail rather than inventing a dense coverage layer.

Suggested branch: `feat/umka-map-timeseries`.

## Then: explainable inspection baseline

Implement sustained absolute LOS velocity and slope-change rules using elapsed
time. Agree thresholds and persistence/quality criteria with the team and, where
possible, an engineer. Link eligible signals to nearby assets and explain each
priority with dates, units, quality, and supporting observations.

Acceptance: a selected priority has a reproducible reason; missing or noisy
series cannot silently become “low risk.” Validate matched observations against
available independent measurements with compatible geometry and dates.

Suggested branch: `feat/inspection-baseline`.

## Evaluate ML only when the baseline and data support it

Use separate chronological training, calibration, and test periods without
shared raw observations. Fit scaling on training data only. Compare the
autoencoder against the baseline on the same eligible assets and dates. Include
ML in the inspection list only if the held-out comparison supports its use;
otherwise report the comparison and keep the validated baseline.

Automatic new-acquisition processing, notifications, user accounts, and field
inspection records are later milestones. Each needs its own feature document
and acceptance checks.

## Submission check

Test a fresh clone and the deployed URL; confirm setup instructions, data source
and licence, explicit limitations, and the evidence shown by the demo. Capture a
short walkthrough that distinguishes delivered behavior from planned features.
The separate pitch and business-analysis deliverables remain team work outside
this initial implementation scope.
