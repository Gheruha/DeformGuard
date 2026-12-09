# Regional comparison and investigation notes

Branch: `feat/regional-comparison`, based on `28cd239` (`feat/evidence-export`).

## Delivered behavior

Compare all nine native Umka cells over one inclusive period ending at the
applied cutoff. The default is the trailing 365 days; alternatives are 730 days
and the archive through the cutoff. The start is clipped to the archive start.
Changing the period updates the comparison, selected chart/table, summary and
exports together. "Latest date" resets the cutoff without changing the period.

Each row shows signed LOS trend in mm/year, finite/acquisition counts, finite
span, the largest unobserved gap including window edges, full-archive provider
coherence, and either residual scatter or the reason a rate is withheld.
Geographic cell order is retained. Selecting a comparison row focuses and scrolls
to the corresponding evidence panel; the map and cell selectors remain linked.
Short chart windows use month/year labels. shadcn Table, Select, Card, Button and
Textarea components follow the existing light/dark theme and Lucide icon set.

An optional analyst note (1,500 characters) belongs to its dataset, cell, start
and cutoff. Switching back restores that selection's draft. Notes exist only in
page memory: reload/navigation clears them. They are not written to Supabase or
browser storage. Download to retain a note. Exports label notes as user-entered
interpretations, not independently validated findings.

## Calculation and interpretation

`lib/regional-trends.ts` implements `regional-theil-sen-v1`:

1. Select original acquisition dates within the inclusive window. Preserve nulls;
   use only finite values for fitting. No interpolation or re-referencing.
2. Calculate every pairwise slope using actual elapsed days; take their median
   and multiply by 365.25 to express mm/year.
3. Use the joint intercept, median(y − slope × elapsed days). Report the median
   absolute residual around that line in mm. It describes scatter, not uncertainty.
4. Withhold the rate unless there are at least 12 finite values spanning at least
   180 days. No interval between finite values, or from a window edge to its
   nearest finite value, may exceed three times the median acquisition spacing
   within the window. Cadence includes acquisition dates whose value is null.
   A gap exactly at the limit is allowed. A defensive 1,000-finite-value cap
   bounds the browser's all-pairs calculation.

These coverage rules are transparent demo defaults, not calibrated scientific
thresholds. A missing rate is never represented as zero or stable ground. Every
cell uses its own available dates in the common window; differences in coverage,
seasonality, correlated errors, reference choice and provider inversion can affect
comparisons. Provider quality describes the full source archive, even at an early
cutoff. The source inversion may bridge disconnected networks using a velocity
assumption; fitting cannot undo that assumption.

The method follows the median-pairwise-slope and joint-intercept definitions in
[SciPy's Theil–Sen documentation](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.theilslopes.html).
No confidence interval, significance claim, hazard model, asset ranking or
prospective warning validation is supplied. Trends are derived from archived
`cum` values and are not the provider's filtered/plate-adjusted velocity product.

## Data and service boundary

The existing read-only `/api/observations/history` endpoint supplies each complete,
pinned history. A shared client loader allows at most three concurrent requests,
prioritizes Cell 05, validates every response and keeps failures local to each
cell. Selection, period and cutoff changes reuse loaded histories. Reload retries
the batch; aborting a batch suppresses late results and queued requests. The
existing client deadline is 16 seconds; the server's bounded reads remain in place.
No database migration, API change, new environment variable or dependency.

Investigation downloads use export schema `deformguard-evidence-v2`. CSV rows
contain the selected observations at API precision, source provenance, window,
method/version, all coverage thresholds, fit result or reasons, and note. Missing
rates are empty with `analysis_status=not_estimated`, never numeric zero. The
printable HTML includes the same analysis metadata, note and interpretation
limits. Export recomputes from the filtered observations using the shared pure
function. Text is escaped for HTML and spreadsheet formulas; filenames include
both window bounds. Legacy calls without investigation options retain schema v1.

## Reproducible checks

Use Node 24, then:

```bash
npm run check
npm run build
git diff --check
npm run dev
```

Automated tests cover signed/zero slopes, irregular dates, an isolated outlier,
inclusive bounds and future exclusion, missing runs and window edges, exact
coverage limits, empty/missing-only periods, real release regressions, request
concurrency, per-cell failures, cancellation, note escaping and export window
consistency. All nine rates and residuals were also independently calculated
with Python's `statistics.median` and agreed within 1e-10.

Expected results for the reviewed release, cutoff **27 February 2024**, trailing
365 days (27 February 2023 through 27 February 2024):

| Cell | Finite / dates | LOS mm/year | Median absolute residual mm | Largest gap days |
| --- | --- | --- | --- | --- |
| 01 | 31 / 31 | −5.39 | 7.71 | 12 |
| 02 | 31 / 31 | −7.67 | 7.01 | 12 |
| 03 | 31 / 31 | −11.02 | 7.94 | 12 |
| 04 | 30 / 31 | −6.44 | 12.18 | 24 |
| 05 | 31 / 31 | −16.11 | 5.84 | 12 |
| 06 | 31 / 31 | −12.39 | 7.24 | 12 |
| 07 | 31 / 31 | −2.04 | 8.48 | 12 |
| 08 | 31 / 31 | −22.38 | 8.43 | 12 |
| 09 | 31 / 31 | −14.85 | 6.55 | 12 |

All span 360 days of finite values, 4 March 2023 to 27 February 2024. The 730-day
window contains a 96-day gap, exceeding its 36-day display limit: all nine rates
are withheld. Selecting Archive through cutoff restores the full history;
Cell 05 has 347 finite and nine missing values.

Manual acceptance:

1. Open `/dashboard`. Expect nine loaded histories and nine default estimates.
2. Inspect Cell 04: chart/table and quality follow; 30 values, one missing.
   The comparison's 24-day unobserved gap differs correctly from the 12-day
   acquisition gap because one dated value is missing.
3. Write a note for Cell 05. Select another cell or period: its note is separate.
   Return to the same selection: the original draft returns.
4. Select trailing two years: no rate, an explicit 96-day-gap explanation, and
   the same selected period in chart and export. Use an initial cutoff of
   28 January 2016: one value, no fit and no chart implying a time trend.
5. Return to the latest date and trailing year. Download CSV and briefing. Open
   both: Cell 05 has 31 dated rows, approximately −16.1052909114144 mm/year,
   the correct bounds, source hash, method thresholds and your note. Open the
   HTML and use Print to check pagination before saving as PDF.
6. Test Light/Dark, keyboard cell selection and 390px mobile width. Only the
   comparison table should scroll horizontally; the page and chart should fit.

## Verification record and remaining boundary

`npm run check` passed: lint, TypeScript and 25 tests. A clean Node 24 production
build passed from a temporary source copy filtered through `.vercelignore`,
without `.env.local` or existing `.next` output. Application Supabase types were
confirmed present in that copy. `git diff --check` passed.

Local browser checks confirmed all nine real API responses, comparison values,
period/cutoff changes, cell selection and focus, note isolation/restoration,
month labels, mobile layout and both themes. Browser console showed no warnings
or errors. Download controls reported preparation, but the browser tool's
file-capture operation timed out; actual browser file saving and print pagination
remain manual acceptance checks. Export content is covered by automated checks. A direct export using the live
Cell 05 API response was parsed with Python: all 31 dates and numeric values
matched the API, and both formats retained the window, rate, note, thresholds
and published dataset hash.

Production preview verification follows the user's commit/push. No production
release or shared database write is part of this feature. The next delivery step
is the demo walkthrough, recorded backup and submission package. Higher-resolution
measurements and independent validation remain prerequisites for asset screening.

Suggested commit: `feat(analysis): compare regional trends and export investigation notes`
