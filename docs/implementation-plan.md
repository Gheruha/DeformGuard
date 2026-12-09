# DeformGuard implementation and delivery plan

Status: research-backed plan, ready for implementation. Updated 9 December 2026.
Submission is 11 December; Demo Day is 12 December. No external data-preparation
work is assumed. The technical work includes acquisition, processing, quality
checks, application features, testing, documentation, and release preparation.

The supporting facts, direct sources, and unresolved access questions are in
[problem-and-data.md](research/problem-and-data.md). This plan supersedes the
original multiweek schedule; it does not mark its milestones as completed.

## 1. Product decision

Build an evidence workspace for planning inspections around State Road 26 at
Umka. The central interaction is:

**Choose a place and historical date → inspect actual observations → understand
their quality and movement trend → review the road context → export the evidence.**

The eventual inspection list adds an explainable order to eligible road
sections. It is conditional on adequate spatial and temporal evidence. The
first useful delivery can be an observation explorer without a ranked list.
Neither version reports failure probability or declares a road safe.

Preserve the existing design, dark mode, shadcn components, and Lucide icons.
Do not redesign the landing page while the data path is unresolved.

### Three explicit delivery levels

| Level | Evidence required | Delivered behaviour | Claims withheld |
| --- | --- | --- | --- |
| A: local inspection evidence | Usable local observations; sufficient native resolution, dates, quality, and calibrated screening parameters | Native measurement map, chart, eligible road sections, transparent inspection candidates, evidence export | Failure prediction and certified safety assessment |
| B: regional historical evidence | Real dated Umka-area cells that pass import checks, but are too coarse or sparse for asset attribution | Native cell footprints, historical chart, source/quality panel, road shown as context | Short-section or building rankings; coarse cells never become precise points on the road |
| C: acquisition-limited demonstration | No usable Umka measurements obtained before the cutoff | Working import/quality workflow and truthful Umka empty state; optionally a separately named, licensed example workspace | Real Umka monitoring, validated detection, or invented measurements |

Target A over the project lifecycle. For the two-day delivery window, prioritize
a credible B, advance to A only when its gates pass, and preserve C as the honest
fallback. A different example must retain its actual geography and scientific
context everywhere, including exports and the pitch.

## 2. Starting point and Git baseline

The foundation is committed as `8039dcb` on `feat/project-foundation`, which
tracks its remote branch. It includes the deployed Next.js application,
Supabase catalog, read-only permissions, themes, and five connection tests.
The repository contains no imported scientific observations. The Python server
still returns empty contract responses.

This planning work lives on `docs/research-plan`, branched from that foundation.
Do not restart from the older `master` before the foundation is integrated.
After the foundation and plan are reviewed, merge them into the integration
branch. Subsequent feature branches start from that current integration state.
If the foundation PR is still open, document stacked branch dependencies and
retarget them after it merges. Avoid unrelated server changes in those branches.

Each feature gets small behaviour-focused commits, a feature document, relevant
tests, and a draft PR. Review the staged diff and generated files before a
commit. Keep credentials, raw archives, environments, and caches out of Git.
Use the existing lockfile and pin new dependencies. Keep application changes
and migrations reviewable together when one requires the other.

## 3. First task: a two-hour data feasibility gate

Branch: `feat/data-feasibility`. Run this before building a live map or claiming
that the requested scientific demonstration is feasible.

| Time box | Work | Evidence to save |
| --- | --- | --- |
| 0–20 minutes | Inspect individual files in the public CEDA processed archive around the verified Umka search area. Check the known FLATSIM item's access and product terms in parallel. | Exact source/product identifiers, footprint, dates, size, licence, access result |
| 20–50 minutes | Read the smallest relevant file/subset. Avoid whole-region ZIPs. Examine the native grid, masks, real finite cells, displacement/time coordinates, reference, units, and sign. | A small original sample, checksum, metadata, native footprint, and acceptance/rejection reasons |
| 50–90 minutes | Extract one dated series and independently plot it. Check nearby cells and actual coverage along the corridor. Inspect LiCSAR 175/153 frame footprints for a possible finer-scale route. | Reproducible extraction command, sample chart, coverage counts, observed gaps, and scale assessment |
| 90–120 minutes | Freeze the first source and select provisional delivery B or C. Record whether local data could later qualify for A. | `data-feasibility.md`, dataset manifest, processing estimate, and explicit go/no-go decision |

The broad search box is not a validated landslide boundary. Use the published
map for context and record the provenance/accuracy of any digitized boundary;
do not present an approximate outline as an official engineering survey.

**Pass for a real-data view:** at least one genuinely observed dated series in
the intended area, known units/sign/reference, usable geometry and quality
interpretation, and permission for the planned display/export. A catalogue
entry, overlapping bounding box, image quicklook, all-masked cells, or average
velocity alone does not pass as a displacement time series.

**Later promotion to asset-level candidates:** additionally establish native spatial
support relative to the corridor, enough distinct targets and epochs, and a
defensible calibration in the baseline branch. The two-hour probe cannot
complete that calibration. A 1 km regional cell does not establish a building
measurement or a short road section's movement. FLATSIM's reported `320.0`
resolution also needs its units and actual sampling support verified before
any local attribution.

The first probe uses small samples and file metadata. Inspect size and local
disk before any larger processing download; never fetch the 232 GB AHB ZIP.
There is no new paid processing subscription in this plan. A paid service or
new compute purchase needs a concrete cost and an explicit spending decision.
An account/access dependency must be surfaced immediately, not hidden behind
repeated retries.

### Secondary processing route

If an accessible LiCSAR frame has a connected, coherent local network, benchmark
one cropped track with the maintained LiCSBAS toolchain. Check actual native
resolution and original data terms. Set up a pinned, separate Python environment
and preserve parameters and software versions. Confirm a sane reference outside
the interpreted moving block; inspect quality and unwrapping/network failures.

Spend at most 30 minutes of the initial gate on LiCSAR footprint inspection.
Any subsequent processing benchmark has a 90-minute wall-time ceiling and an
initial download ceiling of 1 GB, with no paid compute purchase. Stop it if that
budget cannot produce an inspectable series; retain the B/C path. Complete the
benchmark on 9 December and proceed only if measured runtime leaves time for
import, review, and demo testing.
Do not spend the remaining window installing a full raw-SLC SNAP/StaMPS stack.
GEP onboarding plus an approximately 48-hour documented processing estimate is
also outside the submission's critical path. Raw processing remains a later,
measured milestone; existing processed products do not become team-produced
InSAR merely because we import them.

## 4. Data contract and processing architecture

```mermaid
flowchart LR
    Source[Licensed source product] --> Batch[Python extraction and quality checks]
    Batch --> Report[Manifest and rejection report]
    Batch --> Staging[Private staging]
    Staging --> Publish[Atomic approved release]
    Publish --> DB[(Supabase observations and analysis)]
    Publish --> Files[Versioned permitted artifacts]
    DB --> Web[Next.js on Vercel]
    Files --> Web
    Web --> UI[Map, chart, table, evidence export]
```

Python performs reproducible batch analysis. Supabase stores results and
provenance. Next.js reads a published release and serves the interface. Vercel
does not run long InSAR jobs during page requests. The existing FastAPI skeleton
stays untouched until a separate live Python API is demonstrated to be useful.

### Normalized records

| Record | Required content |
| --- | --- |
| Dataset manifest | Provider, URL/identifier, original file checksum, licence/attribution, source product and software version, processing parameters, CRS, units, LOS sign, reference point/area/epoch, track/orbit, native sampling support, quality-field meanings, acquisition range, maximum input acquisition date if known, processing/import dates |
| Measurement location | Stable source ID plus dataset ID; actual point or cell footprint; original coordinates/CRS and converted display geometry; track; provider mask and quality fields |
| Observation | Location ID, acquisition timestamp, original value/unit, converted `displacement_mm`, validity/missing reason, source quality values; unique location/acquisition key |
| Asset context | Versioned road geometry, source feature ID, source date/licence, segment definition, and association method/distance; no invented building condition |
| Analysis run | Dataset/release ID, code version, parameter version, analysis cutoff, maximum input date, method, eligibility rules, and status |
| Finding/evidence link | Run and asset/location IDs, explicit reason, supporting observation IDs, rates/units, temporal support, quality limitations, and spatial corroboration |

Use ISO timestamps and UTC internally. Distinguish acquisition time, product
processing time, import time, and the historical date selected in the UI.
Unknown metadata is `null` with a reason; it is not guessed. Critical unknowns
block quantitative interpretation. For example, P-SBAS exports documented in
centimetres require explicit conversion to millimetres, not a relabelled axis.

Import into staging, validate, then publish the release transactionally. A
repeat import with the same checksum is idempotent. Reject conflicting
duplicates, invalid geometry/dates, nonfinite values, and incompatible tracks.
Do not overwrite the last good release on failure. The UI shows its observation
date and a failed-update/stale-data message when appropriate.

Add PostGIS when real geometries enter the schema. Use indexed bounding-box
queries and metric distance calculations. RLS and explicit SELECT grants expose
only permitted published rows; anonymous/authenticated writes remain denied.
Private staging and privileged import credentials never reach the browser.
Storage access follows each source's redistribution rights. Views/RPCs must
preserve the intended permissions; test them with the public role.

Supabase's current API exposure rules require explicit grants for new public
tables. Discover/pin CLI versions and commands before using them; CLI v3 changed
local/remote targeting. [API exposure change](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically),
[CLI targeting change](https://supabase.com/changelog/supabase-cli-v3)

## 5. Application scope and user flow

Keep one dataset and one orbit active initially. The header must state the real
observation interval and **Historical archive**. Source/track switches must not
silently join different references or coordinate systems.

1. **Coverage view:** MapLibre renders real points or native cell footprints,
   the road context, source attribution, and a signed LOS rate legend when a
   rate is supported. Show excluded/missing areas separately. Do not interpolate
   a heatmap across unobserved ground. Regional data uses regional labels.
2. **Selection:** a map click and an accessible shadcn Data Table select the
   same stable location ID. On mobile, details open in a Sheet/Drawer. Retain
   keyboard focus and support selecting evidence without using the map.
3. **History:** shadcn Chart/Recharts uses actual dates and mm displacement;
   split lines at unsupported gaps. Tooltips show date, value, and validity.
   Display count, timespan, largest gap, track, reference, and source. No smooth
   curve implies observations between acquisitions.
4. **Inspection candidates, if eligible:** show the reason and supporting
   locations before a ranking. Otherwise explain why the section is unassessed.
   No red/green safety labels or invented probability score.
5. **Evidence export:** create a printable briefing and small CSV containing
   the selected observed values, source attribution, units/reference, analysis
   parameters, timestamps, and limitations, subject to source terms. No server
   account or public note-writing endpoint is needed for this demo.

Use shadcn Select/Tabs for dataset/track selection, Alert for limitations,
Badge for status, Table for coverage/candidates, Sheet for details, Skeleton
for loading, and Tooltip for short definitions. Use Lucide icons consistently;
labels must carry meaning independently of colour and icons.

Proposed read endpoints are dataset metadata, spatially bounded measurements,
one location's history, and findings for one immutable run. Validate bounding
boxes, dates, IDs, pagination, and maximum result sizes. Return an explicit
truncation/aggregation indication rather than silently dropping points. Initial
target: no more than 5,000 native features per response, revisited after profiling.
Do not expose every observation in the initial page payload.

Keep `/api/health` as liveness. Extend readiness to report dataset state,
published release, and actual observation interval without equating a working
catalog connection with available measurements. Preserve existing clients when
adding fields. Basemap failure must leave the table/chart usable.

## 6. Explainable baseline and evaluation gate

These are proposed screening/engineering defaults to test. They are not
scientifically validated Umka alarm thresholds. Freeze a parameter manifest
before evaluation, and record any later change as a new analysis version.

| Check | Initial proposal | If it fails |
| --- | --- | --- |
| Provenance and validity | Known units, sign, reference, track and dates; provider-valid masks and documented quality interpretation | No quantitative finding |
| Overall trend | At least 12 valid epochs over at least 180 days | Plot the observed values only |
| Change comparison | At cutoff T, disjoint baseline `(T−270 days, T−90 days]` with at least 12 epochs spanning 120 days; recent `(T−90 days, T]` with at least 6 epochs spanning 30 days | No change classification |
| Large gaps | Flag gaps over 3× the track's median acquisition interval; fit separate eligible spans instead of bridging gaps | Mark the affected window insufficient |
| Spatial corroboration | Prefer at least 3 distinct native targets in the same interpretable ground block; do not count resampled duplicates | Show an isolated location candidate, not a corroborated segment finding |
| Seasonal ambiguity | Less than one annual cycle cannot distinguish seasonal from exceptional change | Show ambiguity; no causal explanation |
| Asset attribution | Sampling support, positional uncertainty and association distance are appropriate for the segment's scale | Regional/point evidence only |

Calculate Theil–Sen slope using elapsed time and annualize consistently
(`mm/day × 365.25`). For the comparison calculate signed
`delta_v = v_recent - v_baseline`, plus the change in absolute rate. Distinguish
direction reversal, increasing magnitude, and slowing. A positive signed
change is not automatically acceleration toward failure.

The 180-day minimum span applies to the overall trend only. The baseline and
recent fits use their own count/span gates above. Boundary observations belong
to one comparison window, never both.

Persist a candidate only after two acquisition-driven updates, each adding a
new valid observation for the candidate while maintaining eligibility. Repeated
runs or slider dates with unchanged observations do not increase persistence.
Show the two supporting dates. Overlapping windows and neighbouring targets are correlated;
neither persistence nor target count is a numerical confidence estimate.
Inspect reference/control areas for common artefacts before publication.

Do not invent a universal mm/year alarm. Derive proposed movement/change
thresholds from documented product uncertainty, reference-area behaviour, and a
reserved calibration interval. If those inputs are inadequate, report rates
and limitations without an automated inspection shortlist.

For eligible findings, use a transparent ordering: corroborated persistent
changes, then sustained movement candidates, then isolated review candidates.
Within a category show and sort by absolute change/rate with deterministic
tie-breaking. Keep unassessed sections in a separate visible list. Every row
shows its rule, thresholds, count, dates, proximity, and supporting chart.
This ordering expresses a screening policy, not expected damage.

### What must be tested

- Import correctness: unit conversions, coordinates, duplicate/conflicting
  records, masks, wrong tracks, missing reference, atomic publish and retries.
- Trend correctness: known slopes at irregular dates, negative/reversing
  slopes, isolated outliers, missing epochs, long gaps, and insufficient spans.
- Replay integrity: every displayed observation is on/before the selected
  cutoff; run IDs remain consistent across map, table, chart, and export.
  Map colours, calculated rates, findings, and exports use that run's cutoff;
  calibration parameters must belong to its documented calibration period.
  A provider's full-archive velocity is shown only in a separately labelled
  full-interval view, never as the rate known at an earlier selected date.
- Sensitivity: vary windows and masks, remove one epoch, and inspect reference
  choices; report when candidates change materially.
- Coverage/workload: observed and eligible section fractions, gaps, rejected
  records, candidates per update, and candidates per observed kilometre with
  the denominator stated. An unobserved kilometre is not a negative result.
- External comparison only if compatible data exist: aligned GNSS LOS bias,
  MAE/RMSE, rate difference, overlap and uncertainty. Paper plots alone do not
  support an independent numerical validation claim.

Code tests establish implementation behaviour. They do not establish that the
observations correctly measure Umka or that the ranking predicts landslides.
Without independently dated outcomes, do not report predictive accuracy,
precision/recall, false-negative rate, or warning lead time.

### ML and replay boundary

The autoencoder is a post-baseline experiment unless the data and time budget
clearly support it. Use chronological train/calibration/test partitions with
no shared raw observations; fit transformations on training data only. Freeze
the score cutoff before the test period and compare on identical eligible
locations and dates. Retain per-date reconstruction residuals for explanation.

A final archive may already incorporate future acquisitions in its processing.
The initial date slider is therefore retrospective archive exploration, even
when it hides later dates. Do not claim a leakage-free monitoring simulation.
True prospective evaluation requires as-available product versions or truncated
upstream processing, including publication latency. If ML lacks useful held-out
evidence, document that and ship the interpretable result.

## 7. Branches, commits, and completion conditions

The sequence below is dependency-based. Estimates are planning ranges, not
promises. Optional branches are cut before the deadline if their gates fail.

| Order / branch | Suggested commits | Done when | Depends on |
| --- | --- | --- | --- |
| 0. `docs/research-plan` | `docs: define evidence-based product and delivery plan` | Research, scope gates, workflow, and acceptance criteria are reviewable | Foundation |
| 1. `feat/data-feasibility` (2 hours) | `feat(data): add reproducible source coverage probe`; `docs(data): record Umka dataset feasibility` | Real sample and provenance pass, or a reproducible rejection explains the delivery level | Plan |
| 2. `feat/observation-import` (3–5 hours) | `feat(data): validate and normalize displacement observations`; `feat(db): publish versioned observation datasets` | Idempotent import, atomic publish, permissions, and source traceability pass | Accepted source/contract |
| 3. `feat/map-history` (4–6 hours) | `feat(map): display native measurement coverage`; `feat(charts): link selections to displacement histories` | One real location traces from map/table to original dated observations; mobile/dark/keyboard states work | Published sample |
| 4. `feat/evidence-export` (2–3 hours) | `feat(replay): explore dated archive observations`; `feat(reports): export traceable inspection evidence` | Cutoffs agree across views and export; sources/limitations retained | Map/history; candidates optional |
| 5. `feat/inspection-baseline` (3–5 hours, conditional) | `feat(analysis): compute quality-gated LOS trends`; `feat(inspections): explain eligible screening candidates` | Algorithm tests, parameter manifest, spatial support, calibration, and evidence links pass | Adequate local data; minimum evidence flow complete |
| 6. `chore/demo-release` (3–4 hours) | `test: verify the deployed evidence workflow`; `docs: document demo results and known limits` | Fresh setup and hosted checks, tagged release candidate, screenshots, demo script and recording completed | Selected delivery level |
| Later. `feat/anomaly-evaluation` | `feat(analysis): evaluate anomaly detection against baseline` | Honest held-out comparison, reproducible model and clear promotion decision | Sufficient data and baseline |

Start the next feature document at `004-data-feasibility.md`; continue sequential
feature numbering for implemented work. Include purpose, sources, behaviour,
configuration, tests, limitations, and evidence of deployment. Do not mark
planned branches/features as delivered merely because their names appear here.

The full sequence exceeds a comfortable two-day window if every conditional
feature is attempted. Scope cuts are therefore part of the plan: preserve real
data and a working map/chart before rankings, animation, ML, or visual polish.

Assign submission-material drafting as a parallel workstream as soon as the
data gate selects B/C: 2–3 hours for evidence-backed SWOT/PESTEL, canvas, and
pitch draft, plus 1–2 hours for recording and rehearsal. This work does not wait
for the optional baseline. Finalize all claims against the actual release.

### Level C execution path

If no usable Umka source passes, complete branch 1 with a reproducible rejection
report. Verify the importer against explicitly labelled, repository-local test
fixtures; do not publish those fixtures as Umka measurements. Skip production
observation publication, the live-data map/history, automated candidates, and
their measurement exports unless a separately named real example passes its
own source and licence gate. Proceed directly to the release branch with the
existing honest Umka state and the acquisition/validation report. The optional
example uses the same contracts but clearly different dataset/region identifiers.

## 8. Deadline and release policy

| Date, Europe/Bucharest | Required result | Cut rule |
| --- | --- | --- |
| 9 December | Source feasibility decision, accepted sample or documented failure; begin normalized import | Stop unresolved source probing after two focused hours; do not keep the whole project waiting for an inaccessible service |
| 10 December, first half | A real published sample shown in a native-scale map and chart, or delivery level C explicitly selected | No new heavy processing route after this point |
| 10 December, second half | Add only feasible baseline/export work; prepare pitch, business canvas, and walkthrough in parallel | Feature freeze by the evening; omit rankings/ML if they lack evidence |
| 11 December | Verify production and clean setup; record short demo; finalize submission materials | Bug fixes, evidence corrections, and packaging only; submit by the organizer's exact cutoff |
| 12 December | Rehearsed demonstration of the frozen release | Use recorded walkthrough if the venue/network fails; identify it as a recording |

The exact submission time of day is not confirmed. Target completion early on
11 December rather than assume midnight. If implementation starts later than
this schedule, preserve the two-hour data gate and reduce scope immediately.

For each release, verify lint/types/relevant tests/build, public data permissions,
and the complete browser → API → published dataset → chart/export path.
Check desktop/phone, both themes, keyboard-only selection, API failure,
missing/masked data, and stale releases. A failed data import keeps the last
published release. A failed web release rolls back to the last verified Vercel
deployment. Keep migrations additive and compatible with the previous app.

Connect Git-based Vercel previews only after the actual foundation is on the
configured production branch. Use test fixtures or an isolated database for
write tests; a preview deployment must not import into the shared production
dataset. Read-only preview access must expose only already approved data.

Proposed performance targets for the small demo: a selected history request and
render completes within 2 seconds on the recorded demo network with a warm app; repeated requests do
not download the whole archive; map failure does not block the table. Record
device/network and timings rather than describing these targets as achieved.

## 9. Submission package and demo acceptance

The brief includes more than a website. Prepare the repository and setup/run
instructions, source/processing manifest, verification report, short demo
video, SWOT and PESTEL informing the Business Model Canvas, and five-minute
business-pitch content. Technical preparation owns the drafts and recording;
the team still needs to rehearse the spoken presentation. No outside researcher
or engineer's response is assumed for delivery.

A three-minute application walkthrough should show:

1. The actual location, source, observation interval, and delivery level.
2. Real coverage and one selected native measurement/cell.
3. Its dated displacement chart, quality/gaps, reference, and units.
4. A supported screening candidate, or the exact reason no candidate is justified.
5. An evidence export and a plain-language explanation of what remains unknown.

For level C, use a different walkthrough: show the real Umka context and
unassessed state, reproduce the source-access/coverage result, demonstrate a
clearly labelled local validation fixture, and show the acquisition report.
If a separate real example is available, demonstrate it under its own name.
Level C is a software/acquisition demonstration, not completion of the original
real-Umka observation target; state that limitation in the submission.

The pitch should explain the inspection-planning problem, user/buyer hypothesis,
working behaviour, existing alternatives, measurement limits, and next
validation step. Do not invent interviews, savings, market size, or success
metrics. Keep academic/noncommercial source restrictions visible when relevant.

Success means a reproducible, understandable demonstration at the scale the
data supports. Every displayed finding traces to evidence; every unsupported
area stays unassessed. A reviewer should be able to explain the evidence and
proposed field check in under three minutes. This usability target still needs
an actual reviewer test.

## 10. After Demo Day

1. Obtain engineering review of asset associations, coverage gates, and
   screening thresholds; collect real workflow feedback and rejection reasons.
2. Acquire finer processed data or benchmark a reproducible single-track raw
   pipeline, then compare against compatible independent ground observations.
3. Run the baseline/ML evaluation under an honest temporal design.
4. Add authenticated inspection notes and audit history when a real user
   workflow requires them; keep write permissions separate from public viewing.
5. Add scheduled acquisition/processing with job monitoring and a last-good
   release policy. Notifications follow only after update reliability and
   responsibilities are defined.
6. Measure processing/storage/support cost per corridor and resolve commercial
   data rights before offering a paid pilot.

The first implementation action is the source-feasibility branch, not another
visual redesign or an uncalibrated risk score.
