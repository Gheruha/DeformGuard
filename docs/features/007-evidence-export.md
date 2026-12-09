# 007 — Historical cutoffs and traceable evidence exports

Branch: `feat/evidence-export`, based on `da15e23`. Implemented 9 December 2026.

## Behavior

The dashboard's date filter selects acquisitions on or before an inclusive UTC
cutoff. The applied date is explicit, separate from an unsubmitted date field.
Apply date validates real calendar dates within the published archive interval;
invalid or empty input leaves the applied selection unchanged. Full archive
restores the final acquisition date. Changing cells preserves the cutoff.

Chart, value table, finite/missing counts, acquisition gap and exports all use
the same filtered observations. Table pagination resets when the cutoff or cell
changes. No observations are interpolated and zero remains valid. A window with
fewer than two finite values directs users to the table instead of suggesting a
trend. The top archive summary retains the complete source interval.

This is a retrospective view of a later-processed archive. It cannot establish
what was known at the selected date, and it is not a prospective warning replay.
Provider quality and eligibility belong to the full archive; they are not
recalculated at the cutoff. The interface and both exports say this explicitly.

## Exports

Both downloads are generated locally from the currently loaded, validated
history. They require a matching published dataset/cell and provenance. Actions
are disabled during loading or a failed history request. No database writes,
new credentials, browser storage or external export service are involved.

**CSV:** one row per selected acquisition, including explicit missing rows,
plus repeated provenance columns so each row remains attributable. Numeric
values retain their API precision, without display rounding. UTF-8 BOM, CRLF
records and quoted text support normal spreadsheet import. Text that could be
interpreted as a spreadsheet formula is prefixed with an apostrophe; numeric
negative displacements remain numeric. Quotes and embedded newlines are escaped.

**Briefing:** a self-contained, script-free HTML document with print styling.
Open the downloaded file and use the browser's Print command to print or save
as PDF. It includes a summary, native bounds, quality, limitations and source
details. The companion CSV contains all selected observations. The briefing's
latest finite estimate is rounded to two decimals; its text explains this.

Both include the dataset ID/content fingerprint, cell ID, cutoff, selected and
full-source date ranges, UTC generation timestamp, dataset publication timestamp,
source sample hash, frame, EPSG:4326 footprint, units/sign/reference, processing,
quality, source URLs, attribution and OGL v3 licence. Dataset/sample hashes are
explicitly distinguished from an export checksum or whole-HDF5 checksum.

Files are named `deformguard-DATASET-CELL-through-YYYY-MM-DD.csv` or `.html`.
Browsers may add a suffix for repeated downloads. No timestamps are substituted
for acquisition dates. Exported observations never extend beyond the cutoff;
the provenance deliberately retains the full source interval.

## Verification

Use Node 24:

```bash
npm run check
npm run build
npm start
```

Browser acceptance checks at `/dashboard`:

1. Select Cell 05, apply **31 December 2020**. Expect 238 acquisition dates,
   229 available values, nine missing, and a 48-day longest acquisition gap.
   The last selected acquisition is **26 December 2020**, not the cutoff date.
2. Download CSV. Check the last observation date, nulls and source columns.
   The downloaded CSV was independently parsed with Python's standard CSV
   reader: all 238 dates/values exactly matched the live read API, all nine
   nulls remained empty with `missing` status, and the published fingerprint,
   reference and licence matched.
3. Download briefing and open it. Its summary must match the view and CSV.
   The downloaded document was rendered and inspected in a browser. Print/Save
   as PDF pagination should also be checked in the team's chosen browser.
4. Apply **28 January 2016**. Cell 05 has one available zero value and no
   missing values. Both table navigation buttons are disabled.
5. Apply an empty date or **1 January 2015**: expect a validation message, with
   the previous applied cutoff retained. Full archive restores all 356 dates.
6. Change the cell with an earlier cutoff applied. Confirm the date persists
   and exports cannot use the old cell's history while the new request loads.
7. Test date controls and downloads at mobile width and in both themes.
   Apply date should retain keyboard focus on its button.
8. A failed history request must disable exports and offer Retry history.
   Local verification encountered real upstream request timeouts; the interface
   showed the error and disabled downloads without substituting values.

Automated tests cover inclusive date boundaries and impossible dates, exclusion
of later observations from summaries/exports, missing-only windows, zero,
numeric precision, mismatched dataset/cell and masked selections, CSV quoting
and formula protection, HTML escaping, provenance and interpretation notices.

Final checks: lint, TypeScript and all 17 tests pass. A fresh copy of the current
source filtered through `.vercelignore` passes the Node 24 production build,
without environment files or prior build output (installed dependencies reused).
The copy includes `lib/supabase/database.types.ts`. Browser checks also confirmed
cell changes retain the cutoff, full-archive reset, table paging, dark/light
controls, retained Apply focus, and no page overflow at 390px width. Development
mode reported a transient Recharts zero-size warning during a layout transition;
the visible chart subsequently rendered correctly.

No new schema or dependency is required. The existing read API still returns a
complete pinned history; filtering is local and is not an access-control boundary.
The original source terms and review are documented in
[the regional release](../../data/releases/umka-regional-v1/README.md).

## Commit and preview

```bash
git add app/dashboard/page.tsx components/archive/explorer.tsx \
  components/archive/history-chart.tsx components/archive/evidence-controls.tsx \
  components/ui/input.tsx lib/archive-view.ts lib/evidence-export.ts \
  tests/evidence-export.test.ts README.md docs/roadmap.md \
  docs/features/007-evidence-export.md
git diff --cached --check
git diff --cached --stat
git commit -m "feat(evidence): add historical cutoffs and traceable exports"
git push -u origin feat/evidence-export
```

This feature is local until committed and pushed. Verify the Git-triggered
Vercel preview reaches READY and repeat the cutoff/download checks there before
merging. If the preceding map/history PR is still open, this branch includes
those commits and should be treated as stacked until that PR is merged.
