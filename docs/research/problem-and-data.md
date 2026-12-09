# DeformGuard: problem, evidence, and data research

Research date: 9 December 2026. Submission: 11 December. Demo Day: 12 December.
The dates are confirmed. No teammate is preparing data; acquisition, processing,
implementation, and delivery must be included in the technical work.

This document separates published evidence, verified repository state, and
proposed product decisions. The executable delivery sequence is in
[the implementation plan](../implementation-plan.md).

## The problem worth solving

A road-maintenance planner needs to decide where to look next, and why. For
DeformGuard the unit of work is an inspection briefing for State Road 26 at Umka:
dated observations, their limitations, and the road sections they can reasonably
inform. The product should reduce the work required to assemble that evidence.
Whether it saves a real engineer time remains a hypothesis to test.

The local problem is well documented. A 2024 study maps the active landslide and
exposed infrastructure, including approximately 1.2 km of State Road 26. It
reports traffic exceeding 13,500 vehicles/day from 2022 and over 490 residents
at the site. These are historical study figures, not a current traffic feed or
an updated population count. The map is contextual evidence, not a sequence of
timestamped failure labels. [Đurić et al., 2024](https://dr.rgf.bg.ac.rs/files/original/a71c08ee925502d4bf715f7f19df09ffa81bdc72.pdf)

The intended daily user is a road-maintenance planner or geotechnical/GIS
engineer. A road authority, municipality, or engineering consultancy is a
prospective buyer. No customer interview, procurement commitment, willingness
to pay, or quantified saving has been established.

## What exists already

Ground-motion maps and inspection prioritization are established capabilities.
TRE ALTAMIRA's Tuscany case describes anomaly maps, persistence checks, expert
interpretation, and suggestions for action. SkyGeo also markets deformation
information for infrastructure inspection planning. Their product descriptions
establish alternatives; they do not establish independent performance results
for this project. [TRE ALTAMIRA](https://site.tre-altamira.com/showcases/wide-area-monitoring-tuscany/),
[SkyGeo](https://www.skygeo.com/insar-for-civil-engineering-infrastructure)

Our credible contribution is a small, transparent, reproducible workflow for a
specific corridor. Every candidate field check should lead back to the source
series and rule that produced it. We should not claim a unique detection
technology, superior accuracy, avoided disasters, or cost savings without a
comparison that supports those claims.

## What radar can and cannot tell us

Sentinel-1 supports deformation observation using radar interferometry. Its
measurements depend on viewing geometry and suitable returned signals.
Line-of-sight (LOS) displacement is a projection relative to a reference, not
total three-dimensional movement. A small LOS value does not establish a stable
slope. Preserve the provider's sign convention and reference; initially keep
ascending and descending tracks separate. [Copernicus Sentinel-1 applications](https://sentiwiki.copernicus.eu/web/s1-applications)

Coverage at Umka is a demonstrated constraint. A 2021 study used 2016–2018
Sentinel-1 observations on ascending track 175 and descending track 153. After
filtering, it retained 29 ascending and 15 descending targets inside the active
landslide, with uneven coverage associated with vegetation. The study also
records a GNSS station relocation and a long interruption. Those histories
cannot be combined without their station and reference metadata.
[Abolmasov et al., 2021](https://dr.rgf.bg.ac.rs/files/original/e84596f5b78b8abf4098247382a0c2da4f22e70f.pdf)

Atmospheric effects, reference movement, unwrapping errors, terrain geometry,
and lost coherence can affect a series. Rapid movement can become difficult to
observe because of sampling and phase ambiguity. Published successful
retrospective forecasts do not make a general failure-prediction service
defensible here. No observations, a flat series, and no rule exceedance must
remain distinct outcomes. [Moretto et al., 2021](https://www.mdpi.com/2072-4292/13/18/3735)

## Data candidates and the evidence we actually have

| Candidate | Verified evidence | Unresolved requirement | Decision |
| --- | --- | --- | --- |
| Copernicus EGMS | The published service country coverage excludes Serbia | A future expansion would require rechecking coverage | Do not use it as an Umka data source |
| CNES FLATSIM Balkan products | LOS time-series cubes, velocities, auxiliary geometry, and quality products are catalogued for October 2014–April 2021; landing page specifies CC BY-NC 4.0 | Actual download authorization, valid Umka cells, reference, and usable resolution | Short access probe; a catalogue entry is not an acquired dataset |
| COMET LiCSAR products + LiCSBAS | Public interferogram/coherence products, roughly 100 m products, OGL v3, and maintained time-series software exist | A matching frame, connected epoch network, usable pixels, actual sampling support, download volume, and processing runtime | Secondary route toward finer local evidence; not an already processed Umka series |
| CEDA Alpine-Himalayan Belt release | Public 2016–2024 velocity/time-series release at 1 km resolution; OGL v3 and citation requirements | Exact valid Umka cells and matching file metadata | Possible regional context; unsuitable for individual road-section or building rankings |
| GEP P-SBAS | Documented on-demand processing route; tutorial estimates about 48 hours and provider guidance requires subscription/onboarding | Access, entitlement, actual queue/runtime, and validated output | Do not make a fresh on-demand job a submission dependency |
| Umka papers and supplements | Local maps and published comparison results exist | No reusable machine-readable Umka InSAR/GNSS series was verified in this bounded search | Use for context; do not digitize plots and present them as imported observations |
| Raw Sentinel-1 SLC + SNAP/StaMPS | This is a technically relevant processing route in the brief | Stack selection, processing environment, compute, reference/atmospheric corrections, and scientific review | Separate later milestone, not a promised two-day deliverable |

Sources: [EGMS coverage FAQ](https://land.copernicus.eu/en/faq),
[CNES Balkan record](https://geodes.cnes.fr/projects/the-balkan-region-insar-flatsim-ground-deformation-products/),
[COMET portal](https://comet.nerc.ac.uk/COMET-LiCS-portal/),
[maintained LiCSBAS documentation](https://comet-licsar.github.io/licsbas/index.html),
[CEDA release](https://catalogue.ceda.ac.uk/uuid/5c8a8297aed24118b23440f6742b860e/),
[LiCSAR data record](https://catalogue.ceda.ac.uk/uuid/52cda2e0e6c04272ae15ac836c1e8493/),
[P-SBAS tutorial](https://terradue.github.io/doc-tep-geohazards-v2/tutorials/gep-sbas-s1.html),
[GEP access requirements](https://discuss.terradue.com/t/how-to-access-processing-services-on-gep-it-requires-an-active-subscription-september-2025-update/1307).

### FLATSIM access and scale finding

A metadata search returned the descending Balkan product
`NSBAS_TS-PKG_S1_BALKANS-D153-VV-2014-2021_IW123_2015-04-02_2021-04-30`,
item `URN:FEATURE:DATA:gdh:e7675c20-d080-3e08-bb95-9242ad837377:V1`.
Its bounding box contains the wider Umka search area, but metadata marks it
`private` and reports spatial resolution `320.0`. This proves that a candidate
is listed, not that it can be downloaded or that its Umka cells contain valid
measurements. Product metadata must establish the resolution's units and actual
sampling support before an asset association is used.

Reproduce the metadata check with this public request; the box is a broad search
area, not the landslide boundary:

```text
GET https://geodes-portal.cnes.fr/api/stac/search?collections=FLATSIM_TIMESERIE&bbox=20.25,44.60,20.45,44.75&limit=5
```

[Exact item record](https://geodes-portal.cnes.fr/api/stac/collections/FLATSIM_TIMESERIE/items/URN:FEATURE:DATA:gdh:e7675c20-d080-3e08-bb95-9242ad837377:V1).
The advertised download was not tested. No access restriction was bypassed.

The product landing page's noncommercial licence conflicts with a generic
Apache licence link in the item metadata. Do not infer commercial rights from
that generic link. Resolve the product-specific terms before publishing derived
data. Even an accessible coarse regional raster would not justify drawing
precise building-level or short road-section conclusions.

The CEDA release is more explicit about public access and licensing, but its
1 km resolution also fails the intended asset-scale use case. Its archive's
geographic bounding box alone does not establish valid measurements at Umka.

### The acquisition decision

Start with a bounded feasibility test, not a large raw-data download. First
inspect the [unpacked CEDA processed archive](https://data.ceda.ac.uk/neodc/comet/publications_data/AHB_LiCSBAS/v1.0)
for the smallest relevant file; avoid the 232 GB full archive. In parallel check
the FLATSIM candidate's access and terms. Inspect LiCSAR footprints on
[track 175](https://data.ceda.ac.uk/neodc/comet/data/licsar_products/175) and
[track 153](https://data.ceda.ac.uk/neodc/comet/data/licsar_products/153) as the
secondary finer-scale processing route. Directory existence is not proof of
an intersecting usable frame. Select the smallest product that supports an
honest demonstration at its actual scale.
If neither supports local quantitative evidence, keep Umka explicitly
unassessed and document why. A separately named example from another geography
may demonstrate the software, but must never become fictional Umka data.

One fallback candidate is the published
[LiCSBAS Campi Flegrei example](https://raw.githubusercontent.com/wiki/yumorishita/LiCSBAS/documents/LiCSBAS_sample_CF.pdf).
Its sample contents and data licence still need verification. It concerns a
different location and process and cannot validate Umka landslide detection.

Do not assume the nominal Sentinel-1 revisit interval. Use actual acquisition
dates. Preserve the original quality measures; temporal coherence, spatial
coherence, and provider-specific confidence fields are not interchangeable.

## Detection approach

Begin with a robust LOS trend and, only with enough observations, a change in
trend. Theil–Sen estimates the median pairwise slope; using elapsed days avoids
treating irregular acquisitions as evenly spaced. Display the rate in mm/year
and the original displacement in mm. This is an implementation choice, not a
certified warning algorithm. [SciPy method documentation](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.theilslopes.html)

Operational research supports checking changes, spatial consistency, and
persistence with expert interpretation. Its locally tuned thresholds must not
be transplanted to Umka. Our thresholds will be explicit, versioned analysis
parameters, calibrated before a held-out comparison. If calibration is not
defensible, deliver descriptive evidence without hazard rankings.
[Raspini et al., 2018](https://www.nature.com/articles/s41598-018-25369-w)

A shallow autoencoder remains an experiment from the brief. Training without
event labels does not validate its alerts. It needs adequate earlier data,
separate calibration/test periods, no shared observations across splits, and
comparison with the baseline. Sparse or highly correlated targets can make
that experiment uninformative. ML is not required for the first useful release.

### Retrospective replay is not a forecast test

A finished time-series product may use the complete acquisition stack to select
points and estimate corrections. Hiding future rows in the interface does not
remove that upstream information. Sequential and full-stack estimation have
different dependencies; the leakage implication is a design inference from
those dependencies. Record the input-stack end date and call the first release
**retrospective archive analysis**. Prospective claims require archived
as-available products or reprocessing at each historical cutoff.
[Ansari et al., sequential-estimation paper](https://igppweb.ucsd.edu/~fialko/insar/Ansari_2017.pdf)

## What validation can establish

Without independent event labels, report import integrity, coverage, gap
distributions, trend sensitivity, reference-area behaviour, and candidate
workload. Synthetic changes can test the algorithm, but must be labelled test
fixtures. They cannot establish real detection accuracy.

Our proposed comparison procedure, if compatible GNSS becomes available, is to
project its east/north/up components into
the product's LOS vector, align reference epochs and dates, and compare the
same moving ground block. Report overlap, bias, MAE/RMSE, and rate differences.
Do not compare total horizontal GNSS displacement directly with LOS movement.
One station cannot validate an entire corridor. These projection and metric
choices are our validation design. Field/geotechnical interpretation is a
separate discipline; the handbook is a reference for that broader context.
[USGS Landslide Handbook](https://pubs.usgs.gov/circ/1325/)

## Product and business hypotheses to test later

The first usability question is whether a reviewer can trace an inspection
candidate to its measurements and explain the proposed field check in under
three minutes. A useful interview should establish the current planning
workflow, acceptable workload, missing information, and what would cause a
candidate to be rejected. This is a proposed test, not a measured result.

A possible commercial model is a paid corridor pilot followed by recurring
analysis and support. Validate the buyer, review responsibilities, data rights,
and processing cost before naming a price. The immediate SWOT is a narrow,
explainable workflow versus unproven coverage and interpretation. The relevant
PESTEL issues are public-sector ownership, operating cost, trust, measurement
limits, local terrain context, and source licensing. These should inform the
business canvas and pitch without becoming unsupported market-size claims.

## Technology choices that support the product

Keep Next.js/TypeScript, shadcn/ui, Lucide, Supabase, and Vercel. Add MapLibre
for geographic layers and shadcn Chart/Recharts for dated plots. A table must
offer the same evidence as the map for keyboard access. MapLibre is a renderer;
it does not supply a production basemap service.
[MapLibre](https://maplibre.org/maplibre-gl-js/docs/),
[shadcn charts](https://ui.shadcn.com/docs/components/chart)

Supabase PostGIS can support indexed spatial queries and metric proximity
checks. Use geography or a suitable projected CRS for distances, not degrees.
Source products and import reports belong in versioned storage; normalized
metadata and observations belong in PostgreSQL. [Supabase PostGIS](https://supabase.com/docs/guides/database/extensions/postgis),
[PostGIS distance semantics](https://postgis.net/docs/ST_DWithin.html)

Use a reproducible Python batch process for scientific work. The current
FastAPI directory is an empty contract skeleton, not a functioning processing
pipeline. Keep it outside the first deployed request path until a measured
requirement justifies a separate service.

OpenStreetMap attribution and data licensing are separate from tile hosting.
Select a compliant tile source or use a background-free geographic view when
unavailable; do not rely on bulk downloading the public OSM tile service.
[OSM licence](https://www.openstreetmap.org/copyright),
[tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
