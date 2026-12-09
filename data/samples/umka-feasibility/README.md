# Umka-area feasibility snapshot

Real source values extracted on 9 December 2026. **Research sample only:
not approved for application publication, road ranking, or safety assessment.**

| Artifact | Meaning |
| --- | --- |
| `sample.csv` | 3,204 rows: nine native cells × 356 acquisition dates; blank values are missing |
| `sample-report.json` | Selection, source identity, byte-range hashes, CSV checksum, raw quality fields, publication blockers |
| `sample.png` | Unsmoothed archive values; no inferred alert or displacement rate |
| `source-probe.json` | CEDA and FLATSIM metadata-check results |
| `grid.dem_par` | Original small grid-definition file from the source directory |

The extraction downloaded 3,866,624 bytes using ranges, rather than the whole
371,251,611-byte product. Range hashes are not a whole-file checksum. The CSV
SHA-256 recorded in the report is:

```text
6a6e58c548a9beb41ae92647ee93601493e3e7a5758f3687f6ed30bdf258f813
```

The source contains dates from 2016-01-28 through 2024-02-27. The longest gap
between acquisition dates is 96 days; there are additional cell-specific
missing values. Counts of finite values range from 343 to 347 per cell.

The approximate target is 44.67 N, 20.30 E. Row/column 76/206 and its eight
neighbors were chosen geometrically before examining values. This point is
not a surveyed asset or official landslide boundary. The source grid uses
0.01-degree spacing and the catalogue describes a 1 km product. Grid
coordinates in the report are not yet approved display footprints.

The plot includes shared spikes and differences between neighboring cells.
These have not been attributed to ground movement, atmosphere, processing,
or other causes. They must not be presented as detected landslide events.
No correction arrays have been added to or subtracted from the source `cum`.

## Source and attribution

Provider: Elliott et al. (2026), AHB deformation, strain and velocity dataset,
NERC EDS Centre for Environmental Data Analysis (CEDA), accessed 9 December
2026. [Dataset catalogue and required citation](https://catalogue.ceda.ac.uk/uuid/5c8a8297aed24118b23440f6742b860e/).
Accompanying publication: Elliott et al. (2026), *Remote Sensing of Environment*,
[doi:10.1016/j.rse.2026.115320](https://doi.org/10.1016/j.rse.2026.115320).

The catalogue lists [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
Contains information licensed under the Open Government Licence v3.0. Retain
these links and the provider attribution with derived displays and exports.
The CSV and plot are DeformGuard extractions/visualizations of the provider's
processed archive; they are not new InSAR processing by this project.

Source frame: `175A_04592_131313`, ascending relative track 175. Exact archive
URL and ETag are in the report. Source reference area: `161:162/132:133`.
Millimetres and positive motion toward the satellite follow the
[LiCSBAS convention](https://github.com/comet-licsar/LiCSBAS/blob/master/bin/LiCSBAS13_sb_inv.py);
the inspected cube lacks explicit unit/sign attributes.

See [feature 004](../../../docs/features/004-data-feasibility.md) for reproduction,
tests, remaining scientific checks, and commit instructions. The scripts write
to ignored working directories; replacing this snapshot requires deliberate
review of the new source, checksums, and results.
