# 011 — LiCSAR update availability

Branch: `feat/licsar-update`, based on committed demo preparation `695fbfc`.
Checked on **11 December 2026**.

## Result and delivered behavior

The requested first recent displacement update is **blocked by unavailable
recent LiCSAR inputs**. This branch delivers a repeatable coverage and freshness
audit, a checked-in evidence report, failure tests and a pinned LiCSBAS source
revision. It does not deliver a processed displacement update or scheduled
monitoring. The published historical release remains the last reviewed dataset.

The official portal, compiled on 7 December 2026, has two frame footprints
containing the approximate Umka search point, longitude 20.30, latitude 44.67:

| Frame | Viewing direction | Published interferogram pairs | Latest acquisition in pairs and epoch catalog | Age at check |
| --- | --- | --- | --- | --- |
| `175A_04592_131313` | Ascending | 1,635 | 27 February 2024 | 1,018 days |
| `153D_04498_131313` | Descending | 1,691 | 20 May 2024 | 935 days |

Both the current and migrated product directories were checked. Neither has a
pair within **14 June–11 December 2026**, the requested 180-day trial window.
The descending frame has later historical data, but its different viewing
direction means it cannot extend the published ascending history. The search
point is not a surveyed road asset or the complete landslide boundary. This
finding concerns these public processed products, not all available raw
Sentinel-1 acquisitions or private processing services.

Evidence: [availability report](../../data/updates/licsar-availability.json).
It records the seven source URLs, retrieval times, SHA-256 checksums, covering
footprints, acquisition dates, pair counts and rejection reasons. File upload
dates are deliberately excluded from observation freshness.

## Run and interpret the check

From the repository root, with Python 3.10+ and system `curl`:

```bash
npm run data:licsar
# Explicit assessment date for a recorded audit:
npm run data:licsar -- --as-of 2026-12-11
.venv/bin/python -m unittest discover -s scripts/data -p 'test_*.py'
```

`--as-of` changes the assessment date; it still downloads today's listings. It
does not recreate what a provider published on a past date. Listings containing
acquisitions after that date are rejected.

- Exit **2**, `status: blocked`: no eligible candidate or a fetch/parse error.
  Inspect `errors` and each frame's `blockers`. The recorded run has no download
  or parsing errors; its rejection is due to stale acquisitions and an empty
  recent network. This is the expected result for the current source data.
- Exit **0**, `status: processing_trial_available`: at least one frame passes
  the availability prerequisites. This never approves publication or implies
  that raster quality has been assessed.

Downloads use verified HTTPS, size limits and a 15-second connection timeout.
The 13 MB portal has a five-minute total download limit; smaller listings have
two minutes each, with up to three requests in parallel. There are no automatic
retries or fallbacks to cached metadata after a network failure. An initial
short-timeout attempt failed; the subsequent complete audit succeeded.

Raw HTML stays under ignored `data/raw/licsar-probe/`. The report is atomically
replaced at `data/updates/licsar-availability.json`, including on a failed check,
so yesterday's successful status cannot silently survive a failed fetch. Use
`--output /tmp/licsar-availability.json` for a check without modifying the
checked-in report. No account, secret, application dependency, database
migration or website configuration change is needed.

The freshness limit is 30 days. A candidate must contain at least three epochs,
one connected network and a closure triangle in the trial window, match the
epoch catalog, and include an acquisition after the reviewed archive cutoff.
These are conservative **engineering prerequisites**, not validated scientific
quality thresholds. The baseline frame and cutoff are explicitly pinned in the
script and must be revised when a different release becomes the baseline.
Every report sets `accepted_for_publication: false`.

## LiCSBAS boundary

The maintained [COMET LiCSBAS fork](https://github.com/comet-licsar/LiCSBAS)
was inspected at commit `7976736b90840463d67a47091e82e1a7e643820a`.
[The source manifest](../../scripts/data/licsbas-source.json) records that pin.
Its source is cloned under ignored `data/raw/licsar/LiCSBAS`; it has **not been
executed**, and its scientific dependencies have not been installed.

LiCSAR supplies unwrapped phase and coherence rasters. LiCSBAS converts and
quality-checks the interferogram stack and estimates a displacement time series;
a successful download alone is not that result. An availability check cannot
establish coherence, unwrapping accuracy, reference stability, displacement
units/sign, usable pixel coverage or uncertainty.

The fork's code licence and the data's source terms are separate. No upstream
code or phase rasters are redistributed in this branch. See the
[COMET LiCSBAS guidance](https://comet-licsar.github.io/licsbas/index.html),
[LiCSAR portal](https://comet.nerc.ac.uk/COMET-LiCS-portal/) and
[product details](https://comet.nerc.ac.uk/comet-lics-portal-product-details/).

## Next dependency and processing acceptance

1. Obtain current interferograms for an Umka frame: request provider processing
   through the portal's contact route, or build a separate raw Sentinel-1 SLC
   processing pipeline. No provider request has been sent. LiCSBAS cannot create
   missing interferograms from a listing or replace the raw SLC processing step.
2. With inputs available, install an isolated environment for the pinned fork,
   download a bounded Umka stack with metadata and checksums, and select enough
   historical support for a stable inversion. The six-month availability window
   is not a prescribed final inversion baseline.
3. Run conversion, interferogram quality checks, loop-closure checks, inversion
   and time-series quality masking. Preserve logs, parameters, reference area,
   missing-value masks, LOS convention and source licence alongside the result.
4. Validate coverage and reference stability and compare any shared dates with
   the historical product while accounting for resolution and reference
   differences. Publish a separately reviewed candidate release; do not splice
   arbitrary pixels, opposite orbits or independently referenced series.
5. Only after one end-to-end update passes, schedule ingestion and report
   acquisition date, processing date, failures and the last accepted release.
   No claim of continuous or real-time displacement monitoring follows from
   merely refreshing the catalog.

## Verification and commit

The complete audit found two stale frames, zero recent pairs, seven source
receipts, no retrieval errors and exit code 2. Application lint, type checking
and all 34 application tests passed. A clean Node 24 production build passed
outside the active development server's build directory. All 15 public
production checks passed, including every reviewed observation in the nine
historical cell histories. No private-case writes or new publication were made.

Python tests cover acquisition versus modification dates, duplicate listings,
malformed dates, footprint selection, disconnected networks, missing/future
epochs, refusal to approve publication, failed download cleanup and replacing
a formerly successful report with a failed audit. Synthetic dates appear only
in unit tests and are never published as observations.

Before committing, rerun the commands above and `git diff --check`. Confirm the
report remains explicitly unapproved and that `data/raw/` is ignored. Suggested
commit: `feat(data): audit LiCSAR coverage and update readiness`.

Follow-up: [feature 012](012-sentinel-raw-update.md) checks the raw Sentinel-1
catalog and starts a separate processing trial. Its available raw inputs do
not alter this audit of the published LiCSAR interferograms.
