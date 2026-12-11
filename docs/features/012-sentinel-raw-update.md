# 012 — Separate Sentinel-1 processing trial

Branch `feat/sentinel-raw-update`, based on `c3c2b77`. Investigation started
11 December 2026. **The reviewed archive through February 2024 remains intact.**

## Available inputs

Raw-source Level-1 Single Look Complex (SLC) imagery is available over Umka in
2025 and 2026. These products retain radar phase; they are not Level-0 telemetry
and not displacement measurements. The absence of recent public LiCSAR
interferograms does not mean the underlying satellite acquisitions are absent.

The public ASF search found 232 IW SLC scenes containing the approximate Umka
point (20.30° E, 44.67° N), from 1 January 2025 through 11 December 2026:

| Track / direction | Satellite | 2025 scenes | 2026 scenes | Latest acquisition |
| --- | --- | --- | --- | --- |
| 175 ascending | S1A | 31 | 15 | 28 June 2026 |
| 175 ascending | S1C | 23 | 27 | 2 December 2026 |
| 175 ascending | S1D | 0 | 20 | 8 December 2026 |
| 153 descending | S1A | 32 | 15 | 27 June 2026 |
| 153 descending | S1C | 22 | 27 | 1 December 2026 |
| 153 descending | S1D | 0 | 20 | 7 December 2026 |

The independent Copernicus burst search returned 116 ascending VV records;
115 parent products match ASF. One historical S1C record from 4 April 2025
does not match the ASF result and is explicitly excluded. Catalog disagreement
is not filled with a replacement observation. CDSE's burst `Name` can start
with `S1A-` even for S1C/S1D: selection uses `PlatformSerialIdentifier` and
`ParentProductName`, checked against ASF, rather than that display name.

[The availability report](../../data/updates/sentinel1-availability.json)
records source URLs, download times, checksums, year counts and the exclusion.
It is a dated catalog snapshot, not proof of usable coherence or ground motion.

## First processing trial

[The trial manifest](../../data/updates/sentinel1-trial.json) fixes:

- Ascending relative orbit **175**, burst **374002**, subswath **IW2**, **VV**.
- **Sentinel-1C**, **8 and 20 November 2026**, a 12-day interval.
- Exact parent scene names, burst UUIDs, footprints and full-scene checksums.
- One processing pair, using the same satellite and burst with unambiguous
  dates. The latest candidate has at least 21 days of orbit-product lead time;
  this is a heuristic, and actual orbit files still need checking in job logs.
- Coherence windows 2 azimuth × 10 range; multilooking 1 azimuth × 4 range,
  following the upstream trial defaults. These parameters need evaluation
  against the returned pixel support and coherence before larger processing.

All 232 full-scene archives would total approximately **1.12 TB** compressed,
before intermediate files. The laptop had approximately 145 GiB available.
The first trial therefore runs the open-source SNAP/SNAPHU workflow beside the
data on Copernicus openEO. We select the source dates and submit our processing
request; this does not depend on COMET updating its LiCSAR archive.

The [CLOUDInSAR workflow](https://github.com/cloudinsar/s1-workflows/tree/fda359de4d5349e58266b15b2e1eba483bc114e6)
is pinned to `fda359de4d5349e58266b15b2e1eba483bc114e6`. Its inspected steps select
bursts, extract complex data, run SNAP interferometry, unwrap with SNAPHU and
geocode the phase/coherence outputs. The upstream code is Apache-2.0; source
data attribution and service terms remain separate. The dated runtime image
`ghcr.io/cloudinsar/openeo_insar:20261204T2324` is recorded, but is a tag rather
than an immutable image digest. The CWL commit does not by itself pin every
runtime dependency. No upstream code is redistributed in this branch.

The backend exposes `run_cwl_to_stac` as a proof-of-concept process. The
[APEx algorithm description](https://algorithm-catalogue.apex.esa.int/apps/sentinel1_sar_interferogram)
documents wrapped phase, unwrapped phase and coherence output. Successful graph
validation only establishes that the request is acceptable; execution and
scientific checks remain separate.

The latest checked job status is recorded in the
[execution receipt](../../data/updates/sentinel1-run.json), tied to the exact
request by its graph hash. This is a timestamped snapshot, not a live feed;
refresh it with the `status` command below. It contains no credentials or
signed result URLs. Zero new observations have been published.

The first trial **finished successfully** on 11 December 2026 at 15:10 UTC.
The backend reports **11 credits** and **1,115 seconds** (18 minutes 35 seconds)
of duration. Logs confirm extraction of both planned S1C parent products,
SNAP interferogram generation, SNAPHU unwrapping and geocoding. The first
continuous status poll encountered HTTP 502; reconnecting confirmed the same
job was still running, and it subsequently finished. No replacement job was
submitted. Exact orbit filenames are not exposed in the collected top-level
logs, so that part of the scientific provenance review remains open.

## First raster inspection

The 94,666,145-byte GeoTIFF was downloaded and hashed. The
[download receipt](../../data/updates/sentinel1-download.json) and
[raster inspection](../../data/updates/sentinel1-raster-inspection.json) agree
on SHA-256 `45f2fcc0586119cc2bdf9a64c010b4a8f0622cd5b0babbbe8e23d3a4eefd0d06`.
The file is kept under ignored `data/raw/sentinel1/results/`.

- The actual grid is EPSG:4326, 7,161 × 1,890 pixels, with spacing
  0.0001796630568° on both axes. Grid spacing is not a validated measurement
  resolution or road-asset footprint.
- Bounds are approximately 19.401–20.688° E, 44.483–44.823° N, containing Umka.
- The three bands are `Phase_ifg_VV`, `Unw_Phase_ifg_VV` and `coh_VV`.
- The inspected Umka box contains 111,556 finite pixels per band. Median
  coherence is **0.3434**; **61.88%** are at or above 0.3. All sampled coherence
  values lie within 0–1. This describes the returned data, not a quality pass.
- Band units and explicit nodata values are absent from raster metadata.
  Finite values cannot substitute for a reviewed validity mask. No conversion
  to millimetres, trend estimate, landslide detection or safety claim was made.

The processing route has now produced a real November 2026 interferogram.
It has **not** produced a validated 2025–2026 displacement series. The next
step is source-convention/mask review and a closure triangle, followed by a
carefully designed time-series stack. The original archive is unchanged.

## Commands and job state

The catalog command requires Python 3.10+ and system curl, without an account:

```bash
npm run data:sentinel -- --as-of 2026-12-11
```

The default output updates the report and prepared manifest. **While a job is
active, keep its manifest fixed.** For a fresh availability check, use separate
paths so the new selection cannot replace its inputs:

```bash
npm run data:sentinel -- --output /tmp/sentinel-availability.json \
  --trial /tmp/sentinel-trial.json
```

`--as-of` limits acquisition dates; it does not recreate a past catalog state.
Result-limit hits, missing pagination, invalid dates, wrong products, invalid
geometry and inconsistent selected metadata fail explicitly. An unmatched
parent is recorded and excluded; it cannot enter the trial. A failed discovery
overwrites its outputs with a blocked status. Exit 0 means raw inputs and a
trial are available, not that processing or publication has succeeded.

Install the processing client separately from the website and existing data
environment. Python 3.12 was used for this trial:

```bash
python3.12 -m venv data/raw/sentinel1/.venv
data/raw/sentinel1/.venv/bin/python -m pip install -r scripts/data/requirements-sentinel.txt
data/raw/sentinel1/.venv/bin/python scripts/data/sentinel_job.py login
data/raw/sentinel1/.venv/bin/python scripts/data/sentinel_job.py validate
data/raw/sentinel1/.venv/bin/python scripts/data/sentinel_job.py create
data/raw/sentinel1/.venv/bin/python scripts/data/sentinel_job.py start
data/raw/sentinel1/.venv/bin/python scripts/data/sentinel_job.py status
data/raw/sentinel1/.venv/bin/python scripts/data/sentinel_job.py logs
```

The account owner signs in through Copernicus's device authorization page.
Tokens stay in ignored `data/raw/sentinel1/auth/` with restricted directory/file
permissions. Never commit tokens, signed result links or private logs. Job state,
full logs, environment freeze and result metadata also stay under ignored raw
data. The runner redacts URLs in console errors.

`create` saves the intent before submitting and reuses an existing job with the
same graph hash. An ambiguous timeout requires checking remote jobs before
retrying; it never silently creates another job. `start` only starts a created
job; a failed/cancelled job requires investigation. `status` and `logs` are
read-only. `cancel` stops the job; `results` saves result metadata only after a
finished status. None of these commands imports or publishes measurements.

After the finished status, retrieve the result metadata, download the GeoTIFF
and inspect it locally:

```bash
data/raw/sentinel1/.venv/bin/python scripts/data/sentinel_job.py results
data/raw/sentinel1/.venv/bin/python scripts/data/fetch_interferogram.py
data/raw/sentinel1/.venv/bin/python scripts/data/inspect_interferogram.py \
  data/raw/sentinel1/results/phase_coh_20261108T163259_20261120T163259.tif
data/raw/sentinel1/.venv/bin/python -m unittest discover -s scripts/data -p 'test_interferogram.py'
```

The downloader accepts one TIFF from the observed Copernicus result host,
rejects redirects and unsafe filenames, enforces a 512 MiB byte limit and
preserves an existing file on failure. Signed URLs remain in ignored metadata;
the public download receipt contains only the filename, size, hash and host.
The returned STAC collection uses a global bounding box and a temporal interval
containing only the primary acquisition. Those are not accepted as accurate
output coverage or a complete pair definition: use the raster geometry and
the verified pair manifest/logs when inspecting or adapting the result.

The inspector checks WGS84 geometry and the Umka box (20.27–20.33° E,
44.64–44.70° N), then reports band descriptions, declared masks, finite values,
valid zeros and descriptive quantiles. It identifies coherence only from an
explicit band description; missing labels are reported instead of guessing the
band order. The coherence 0.3 summary is descriptive, not a calibrated quality
gate. Phase is never converted into displacement. Reports remain unapproved.

The request includes a **100-credit budget**, not a guaranteed backend-enforced
cap. The client documentation notes that some backends do not enforce this
field. Only one pair is submitted; no credit purchase or recurring workload is
configured. Copernicus documents a monthly free allocation, but account balance
and actual consumption must be checked independently in the
[billing page](https://marketplace-portal.dataspace.copernicus.eu/billing).
The trial's estimate endpoint returned HTTP 501 (unsupported), so no cost
estimate is represented as verified.
See [credit usage](https://documentation.dataspace.copernicus.eu/APIs/openEO/credit_usage.html).

## Acceptance before a 2025–2026 release

1. Finish this one-pair execution. Verify the actual source products, orbit
   files, DEM, software versions and processing logs. Inventory returned assets
   and checksums; confirm footprint, CRS, resolution, nodata and units.
2. Inspect coherence and finite unwrapped phase around Umka. Identify disconnected
   regions, water and low-coherence areas. A phase raster alone cannot distinguish
   atmospheric effects, topographic residuals or unwrapping errors from movement.
3. If the pair is useful, process a small connected triangle and check closure.
   Then design a redundant temporal network for 2025–2026. Begin with compatible
   S1C acquisitions from April 2025; evaluate S1A overlap and cross-platform
   compatibility before filling January–March or introducing S1D.
4. Build and verify the adapter into LiCSBAS (or evaluate MintPy if it fits these
   outputs better). The current LiCSBAS downloader expects LiCSAR conventions;
   arbitrary SNAP GeoTIFFs cannot simply be renamed and imported. Verify LOS
   sign/units, masks, grid alignment, reference area and temporal inversion.
5. Keep the result as a **separate candidate release**, with its own time origin,
   spatial support, reference and provenance. If continuity with the historical
   archive is wanted, independently process overlapping dates around 2024 and
   assess the reference offset. Never append independently referenced numbers
   onto the old series or overwrite the reviewed observations.
6. Publish only after quality review. No road-specific rankings, safety status,
   warning performance or real-time displacement claim follows from this trial.

## Verification

The live catalog check passed and the one-pair graph passed backend validation.
All 28 standard data tests and two isolated raster-inspection tests passed,
along with 34 application tests, lint and type checking. The two raster tests
are explicitly skipped in the original environment without rasterio and run
separately in the Sentinel environment. A
clean Node 24 production build passed outside the active dev server directory.
All 15 public production checks passed, including every reviewed historical
observation. These checks do not establish the trial's scientific quality.

Python tests cover real catalog records, the misleading burst-name prefix,
unmatched parent exclusion, partial results, future dates, product and footprint
checks, same-satellite pair selection, altered graphs and duplicate-job guards.
Application checks remain separate from satellite processing acceptance.

The first processing-trial feature is ready to commit; scientific publication
is a separate milestone. Stage only the scripts, documentation, public metadata
fixture and unapproved reports:

```bash
git add CONTRIBUTING.md README.md package.json docs/roadmap.md \
  docs/features/011-licsar-update.md docs/features/012-sentinel-raw-update.md \
  data/updates/README.md data/updates/sentinel1-*.json \
  scripts/data/sentinel_catalog.py scripts/data/sentinel_job.py \
  scripts/data/fetch_interferogram.py scripts/data/inspect_interferogram.py \
  scripts/data/requirements-sentinel.txt scripts/data/test_sentinel.py \
  scripts/data/test_interferogram.py scripts/data/test_interferogram_download.py \
  scripts/data/fixtures/sentinel-catalog-sample.json
git diff --cached --stat
git commit -m "feat(data): process the first Umka Sentinel-1 interferogram"
```

Primary API references: [ASF search parameters](https://docs.asf.alaska.edu/api/keywords/),
[Copernicus burst API](https://documentation.dataspace.copernicus.eu/APIs/Sentinel-1%20SLC%20Burst.html),
and [Copernicus SLC products](https://documentation.dataspace.copernicus.eu/Data/SentinelMissions/Sentinel1.html).
