import { historySummary, type ArchiveCell, type ArchiveObservation, type ArchiveSummary } from "./archive-view";

export const retrospectiveNotice = "Retrospective filter of a later-processed archive, not evidence of what was known at the cutoff. Provider quality describes the full source archive, not a cutoff-specific assessment.";
export const regionalNotice = "Approximately 1 km native cells. Single-track line-of-sight estimates, not vertical displacement or individual road/building measurements. No safety assessment, inspection ranking or warning is established.";
export const licenceUrl = "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/";

export function validCutoff(cutoff: string, dataset: ArchiveSummary) {
  return /^\d{4}-\d{2}-\d{2}$/.test(cutoff) && Number.isFinite(Date.parse(cutoff)) &&
    new Date(cutoff).toISOString().slice(0, 10) === cutoff &&
    cutoff >= dataset.firstDate && cutoff <= dataset.lastDate;
}

export function observationsThrough(rows: ArchiveObservation[], cutoff: string) {
  return rows.filter(row => row.observed_on <= cutoff);
}

export function evidenceSnapshot(dataset: ArchiveSummary, cell: ArchiveCell, rows: ArchiveObservation[], cutoff: string, generatedAt: string) {
  if (!validCutoff(cutoff, dataset) || !dataset.provenance || cell.dataset_id !== dataset.id || !cell.mask_passed) {
    throw new Error("Evidence does not match the published selection");
  }
  const observations = observationsThrough(rows, cutoff);
  if (!observations.length) throw new Error("No acquisition dates in this selection");
  const summary = historySummary(observations);
  const metadata: Record<string, string | number> = {
    export_version: "deformguard-evidence-v1",
    generated_at_utc: generatedAt,
    dataset_id: dataset.id,
    dataset_content_sha256: dataset.provenance.contentSha256,
    dataset_published_at_utc: dataset.provenance.publishedAt,
    cell_id: cell.cell_id,
    cutoff_inclusive: cutoff,
    selection_first_acquisition: observations[0].observed_on,
    selection_last_acquisition: observations.at(-1)!.observed_on,
    selection_dates: observations.length,
    available_values: summary.valid,
    missing_values: summary.missing,
    longest_acquisition_gap_days: summary.longestGapDays,
    source_archive_first_date: dataset.firstDate,
    source_archive_last_date: dataset.lastDate,
    source_frame: dataset.frame,
    source_row: cell.source_row,
    source_col: cell.source_col,
    west: cell.west, south: cell.south, east: cell.east, north: cell.north,
    crs: "EPSG:4326",
    units: "mm",
    positive_direction: "toward_satellite",
    reference_area: dataset.reference,
    source_sample_sha256: dataset.provenance.sourceSampleSha256,
    source_product: dataset.provenance.sourceProduct,
    source_catalogue: dataset.source,
    licence: dataset.provenance.licence,
    licence_url: licenceUrl,
    attribution: dataset.attribution,
    processing: dataset.provenance.processing,
    provider_mask: "eligible",
    provider_quality_full_archive_json: JSON.stringify(cell.quality),
    retrospective_limit: retrospectiveNotice,
    interpretation_limit: regionalNotice,
    source_limitations: dataset.provenance.limitations.join("; "),
  };
  return { metadata, observations, summary };
}

export type EvidenceSnapshot = ReturnType<typeof evidenceSnapshot>;

/** Escape quotes/newlines; neutralize spreadsheet formulas in text, not numeric negatives. */
export function csvField(value: string | number | null) {
  if (value === null) return "";
  if (typeof value === "number") return String(value);
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function evidenceCsv(snapshot: EvidenceSnapshot) {
  const keys = Object.keys(snapshot.metadata);
  const header = ["observed_on", "displacement_mm", "availability", ...keys];
  const metadata = Object.values(snapshot.metadata);
  const rows = snapshot.observations.map(row => [row.observed_on, row.displacement_mm,
    row.displacement_mm === null ? "missing" : "available", ...metadata]);
  return "\uFEFF" + [header, ...rows].map(row => row.map(csvField).join(",")).join("\r\n") + "\r\n";
}

const html = (value: string | number) => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Self-contained, script-free briefing, printable with the browser's Print command. */
export function evidenceBriefing(snapshot: EvidenceSnapshot) {
  const { metadata: m, summary } = snapshot;
  const entries = (keys: string[]) => keys.map(key => `<tr><th>${html(key.replaceAll("_", " "))}</th><td>${html(m[key])}</td></tr>`).join("");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>DeformGuard evidence · ${html(m.cell_id)} · ${html(m.cutoff_inclusive)}</title>
<style>
@page{size:A4;margin:16mm}*{box-sizing:border-box}body{max-width:900px;margin:40px auto;padding:0 24px;color:#182a2c;background:white;font:14px/1.5 system-ui,sans-serif}h1{font-size:30px;line-height:1.2;margin:8px 0 16px}h2{font-size:18px;margin:26px 0 10px}.brand{color:#17665d;font-weight:700;letter-spacing:.12em;font-size:12px}.notice{border-left:4px solid #17665d;padding:12px 16px;background:#f0f8f6}.stats{display:flex;flex-wrap:wrap;gap:12px;margin:20px 0}.stats p{flex:1;min-width:120px;border:1px solid #cad9d6;border-radius:8px;padding:12px;margin:0}.stats strong{display:block;font-size:24px}table{border-collapse:collapse;width:100%;font-size:12px}th,td{text-align:left;vertical-align:top;padding:7px;border-bottom:1px solid #dce5e3;overflow-wrap:anywhere}th{width:30%;font-weight:600}tr{break-inside:avoid}h2{break-after:avoid}.muted{color:#536965;font-size:12px}@media print{body{margin:0;padding:0;font-size:11px}.screen-only{display:none}h1{font-size:24px}h2{margin-top:16px}th,td{font-size:10px;padding:5px}.notice{background:white}}
</style></head><body>
<p class="brand">DEFORMGUARD / REGIONAL ARCHIVE</p><h1>Historical evidence briefing</h1>
<p>Umka, Serbia · Cell ${html(m.cell_id)} · Acquisitions through <strong>${html(m.cutoff_inclusive)}</strong> (inclusive)</p>
<p class="screen-only muted">Use your browser’s Print command to print or save as PDF. The companion CSV contains all selected observations at their stored precision.</p>
<div class="notice"><strong>Historical evidence, not a safety assessment.</strong><p>${html(regionalNotice)}</p><p>${html(retrospectiveNotice)}</p></div>
<div class="stats"><p><strong>${summary.valid}</strong>available values</p><p><strong>${summary.missing}</strong>missing values</p><p><strong>${summary.longestGapDays} days</strong>longest acquisition gap</p></div>
<p>Latest finite estimate in this selection: ${summary.last ? `${html(summary.last.displacement_mm!.toFixed(2))} mm on ${html(summary.last.observed_on)}` : "none"}. Positive means motion toward the satellite along its line of sight. This summary rounds to two decimals; the CSV retains API precision.</p>
<h2>Selection and native footprint</h2><table>${entries(["cell_id","cutoff_inclusive","selection_first_acquisition","selection_last_acquisition","selection_dates","source_archive_first_date","source_archive_last_date","source_frame","west","south","east","north","crs","reference_area"])}</table>
<h2>Provider quality and interpretation</h2><table>${entries(["provider_mask","provider_quality_full_archive_json","processing","source_limitations"])}</table>
<h2>Source and reproducibility</h2><table>${entries(["dataset_id","dataset_content_sha256","dataset_published_at_utc","source_sample_sha256","source_product","source_catalogue","licence","licence_url","attribution","generated_at_utc","export_version"])}</table>
<p class="muted">The dataset hash identifies the published archive content; it is not a checksum of this export or the complete original HDF5 file. Missing values are retained, never interpolated or replaced with zero. No trend or hazard model is computed. Contains information licensed under the Open Government Licence v3.0.</p>
</body></html>`;
}
