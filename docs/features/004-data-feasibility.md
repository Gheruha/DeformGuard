# 004 — Reproducible Umka data acquisition

Branch: `feat/data-feasibility`, based on planning commit `faa5abd`.
Implemented 9 December 2026. This is a local data-tooling feature; it does not
publish observations to Supabase or change the deployed website.

## Result and delivery decision

We extracted real archive values near Umka from CEDA frame
`175A_04592_131313`. The fixed nine-cell sample contains 356 acquisition dates,
28 January 2016–27 February 2024. Each cell has 343–347 finite values; missing
values remain missing. Selection is based on distance to the approximate search
point (44.67 N, 20.30 E), never on movement magnitude.

This establishes that a dated regional sample is obtainable. Continue toward
the regional historical explorer (delivery B), with publication conditional on
the checks below. **The real-data publication gate has not passed.** The current
website must still say that no reviewed observations are available. This
feature completes the acquisition tooling and saves its evidence; it does not
complete scientific validation or promise a road-level assessment.

The [CEDA catalogue](https://catalogue.ceda.ac.uk/uuid/5c8a8297aed24118b23440f6742b860e/)
describes a 1 km regional product. Its scale cannot justify assigning movement
to a building or short road section. The inspected grid has 0.01° spacing, with
268 rows and 375 columns. Source `refarea` is `161:162/132:133`; it is a grid
reference, not proof of independently verified stable ground.

## Delivered commands

Use Node 24 and Python 3.12. Run from the repository root:

```bash
npm ci
npm run data:probe
python3.12 -m venv .venv
.venv/bin/python -m pip install -r scripts/data/requirements.txt
.venv/bin/python scripts/data/inspect_sample.py
```

The metadata probe fetches the candidate directory, grid definition, and up to
five FLATSIM catalogue matches. It writes `data/feasibility/source-probe.json`.
Provider failures are recorded and make the command exit nonzero. A successful
metadata request is never represented as a successful scientific import.

The Python extractor reads only the needed HTTP byte ranges of the 371,251,611
byte HDF5 file. It requires HTTP 206, exact byte ranges and file size, and a
consistent strong ETag. Reads are capped at 16 MB and a 180-second budget, with
individual requests bounded at 20 seconds. A slow or changed source fails
explicitly. It does not retrieve the 232 GB ZIP or require provider credentials.

Outputs, all under ignored `data/feasibility/`:

- `sample.csv`: nine native cells for every acquisition date, with blanks for
  missing values and `unreviewed` on every row.
- `sample-report.json`: source URL, file size, ETag, downloaded-range SHA-256
  receipts, extracted CSV checksum, grid, reference, quality fields, gaps,
  explicit publication blockers, and success/failure status.
- `sample.png`: a plot of source values without interpolation or fitted trends.

The whole-file SHA-256 remains null because the entire source file was not
acquired. Range hashes and the CSV checksum are labelled separately. The
extractor validates dates, dimensions, and spatial bounds before producing a
sample. It preserves source values and does not fill gaps, smooth, re-reference,
or subtract correction arrays.

A reviewed run is saved under [data/samples/umka-feasibility](../../data/samples/umka-feasibility/README.md).
These research artifacts are not production fixtures. Re-running commands does
not overwrite the committed snapshot. On failure, consult the current report;
a plot/CSV left by an earlier successful run is not evidence that the new run
succeeded. Abrupt termination may leave a `.part` file; remove that specific
partial file only after confirming its writer has stopped, then retry.

## Scientific limits and the next feature

The cube has no units/sign attributes. The plotted millimetres and positive
LOS decrease convention come from the
[LiCSBAS inversion implementation](https://github.com/comet-licsar/LiCSBAS/blob/master/bin/LiCSBAS13_sb_inv.py).
They are recorded as a software convention, not a source attribute. Positive
LOS motion is toward the satellite; it is not automatically vertical uplift.

Before publishing the regional sample in `feat/observation-import`:

1. Check the companion masked velocity raster and apply the provider mask.
   Finite cumulative values alone do not mean a cell passed the final mask.
2. Verify pixel center/footprint conventions against the companion GeoTIFF.
3. Resolve the archived `cum` variable's correction/reference conventions.
   The file also contains `tide`, `iono`, and `gacos`; their presence alone does
   not establish what has already been applied. Do not double-correct values.
4. Interpret quality fields (`coh_avg`, `n_gap`, `n_unw`, `n_loop_err`,
   `maxTlen`, `resid_rms`) and carry the reviewed meanings into the manifest.
5. Publish only through a validated, versioned import. Keep retrospective
   history distinct from a prospective warning system.

If these checks fail, retain the sample as unreviewed research evidence and
keep the public Umka state unassessed. Do not turn coarse cells into road
rankings to make the demonstration look complete.

FLATSIM remains a metadata-only alternative. The returned visibility values
are retained; private products are not downloaded. Its product-page terms and
generic catalogue licence link need reconciliation before reuse.

## Tests and verification

```bash
npm run check
.venv/bin/python -m unittest discover -s scripts/data -p 'test_*.py'
npm run build
git diff --check
```

JavaScript tests cover failed HTTP responses, declared and streamed oversize,
truncation, stream errors, preservation of a previously complete file, and
successful checksums. Existing catalog-connection tests remain in the suite.
Python tests cover range caching/seeking/EOF, byte/time budgets, changed ETags,
wrong response ranges/status, truncation, duplicate/reversed/invalid dates,
missing-value preservation, and out-of-grid selection. All network failure
tests use local mocks; the recorded sample extraction is the separate real
source check.

Manual review: open `sample.png`, check report dates and finite counts against
the CSV, and confirm every row is `unreviewed`. A complete date index does not
mean every cell has a value on every date. No deployment or database migration
is part of this feature.

## Commit

```bash
git add .gitignore eslint.config.mjs package.json scripts/data tests/download.test.ts README.md docs/features/004-data-feasibility.md data/samples/umka-feasibility
git diff --cached --stat
git diff --cached --check
git commit -m "feat(data): add reproducible Umka source feasibility checks"
```

This branch is stacked on the research plan, not the old `master`. Keep that
base when reviewing or merging. Raw downloads, environments, and generated
working reports stay ignored.
