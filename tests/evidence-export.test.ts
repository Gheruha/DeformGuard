import assert from "node:assert/strict";
import test from "node:test";
import type { ArchiveCell, ArchiveSummary } from "../lib/archive-view";
import { csvField, evidenceBriefing, evidenceCsv, evidenceSnapshot, observationsThrough, retrospectiveNotice, validCutoff } from "../lib/evidence-export";

const dataset: ArchiveSummary = {
  id: "reviewed-archive", firstDate: "2020-01-01", lastDate: "2020-04-06", epochs: 4,
  source: "https://example.org/source", frame: "175A", reference: "161:162/132:133",
  attribution: 'Provider, "Research"\nSecond line',
  provenance: {
    contentSha256: "a".repeat(64), publishedAt: "2026-12-09T12:00:00Z",
    sourceSampleSha256: "b".repeat(64), sourceProduct: "https://example.org/cum.h5",
    licence: "OGL-3.0", processing: "Original cumulative values retained", limitations: ["Regional scale"],
  },
};
const cell: ArchiveCell = { dataset_id: dataset.id, cell_id: "r1c1", mask_passed: true,
  south: 44, north: 44.01, west: 20, east: 20.01, source_row: 1, source_col: 1, quality: { coh_avg: 0.4 } };
const rows = [
  { observed_on: "2020-01-01", displacement_mm: 0 },
  { observed_on: "2020-01-13", displacement_mm: -2.123456789 },
  { observed_on: "2020-02-01", displacement_mm: null },
  { observed_on: "2020-04-06", displacement_mm: 999 },
];
const generatedAt = "2026-12-09T12:30:00.000Z";

test("inclusive UTC cutoffs reject invalid dates and do not leak later observations into summaries", () => {
  for (const date of ["", "2020-02-31", "2020-2-01", "2019-12-31", "2020-04-07"]) assert.equal(validCutoff(date, dataset), false);
  assert.equal(validCutoff("2020-02-29", dataset), true);
  assert.equal(validCutoff(dataset.firstDate, dataset), true);
  assert.equal(validCutoff(dataset.lastDate, dataset), true);
  assert.deepEqual(observationsThrough(rows, "2020-01-01"), [rows[0]]);
  const snapshot = evidenceSnapshot(dataset, cell, rows, "2020-02-10", generatedAt);
  assert.deepEqual(snapshot.observations, rows.slice(0, 3));
  assert.equal(snapshot.summary.valid, 2);
  assert.equal(snapshot.summary.missing, 1);
  assert.equal(snapshot.summary.last?.displacement_mm, -2.123456789);
  assert.equal(snapshot.summary.longestGapDays, 19);
  assert.equal(snapshot.metadata.selection_last_acquisition, "2020-02-01");
  assert.equal(snapshot.metadata.source_archive_last_date, "2020-04-06");
  assert.throws(() => evidenceSnapshot(dataset, { ...cell, dataset_id: "old" }, rows, dataset.lastDate, generatedAt));
  assert.throws(() => evidenceSnapshot(dataset, { ...cell, mask_passed: false }, rows, dataset.lastDate, generatedAt));
  assert.throws(() => evidenceSnapshot({ ...dataset, provenance: undefined }, cell, rows, dataset.lastDate, generatedAt));
});

test("CSV keeps numeric precision, zero, explicit missing values and the provenance on every row", () => {
  const csv = evidenceCsv(evidenceSnapshot(dataset, cell, rows, "2020-02-01", generatedAt));
  assert.ok(csv.startsWith('\uFEFF"observed_on","displacement_mm","availability"'));
  assert.ok(csv.includes('"2020-01-01",0,"available"'));
  assert.ok(csv.includes('"2020-01-13",-2.123456789,"available"'));
  assert.ok(csv.includes('"2020-02-01",,"missing"'));
  assert.ok(!csv.includes(',999,"available"'));
  assert.equal(csv.split(dataset.provenance!.contentSha256).length - 1, 3);
  assert.ok(csv.includes('"Provider, ""Research""\nSecond line"'));
  assert.ok(csv.includes(retrospectiveNotice));
  assert.ok(csv.endsWith("\r\n"));
});

test("CSV text cannot become a formula while negative measurements stay numeric", () => {
  for (const text of ["=1+1", "+SUM(A1)", "@SUM(A1)", "-cmd", "\t =1", "\r=1"]) assert.ok(csvField(text).startsWith('"\''));
  assert.equal(csvField(-2.123), "-2.123");
  assert.equal(csvField(null), "");
});

test("printable briefing is self-contained, escapes source text, and retains missing-only windows", () => {
  const changed = { ...dataset, attribution: '<script>alert("test")</script>' };
  const snapshot = evidenceSnapshot(changed, cell, rows.map(row => ({ ...row, displacement_mm: null })), "2020-02-01", generatedAt);
  const briefing = evidenceBriefing(snapshot);
  assert.ok(!briefing.includes("<script>"));
  assert.ok(briefing.includes("&lt;script&gt;"));
  assert.ok(briefing.includes("Latest finite estimate in this selection: none"));
  assert.ok(briefing.includes("@media print"));
  assert.ok(briefing.includes(dataset.reference));
  assert.ok(briefing.includes(dataset.provenance!.contentSha256));
  assert.ok(briefing.includes("Open Government Licence v3.0"));
  assert.ok(briefing.includes(retrospectiveNotice));
});

test("investigation exports use the shared window and retain safely escaped, unvalidated notes", () => {
  const note = '=test,"quoted"\n<script>alert(1)</script>';
  const snapshot = evidenceSnapshot(dataset, cell, rows, "2020-02-10", generatedAt, { start: "2020-01-13", note });
  assert.deepEqual(snapshot.observations, rows.slice(1, 3));
  assert.equal(snapshot.metadata.export_version, "deformguard-evidence-v2");
  assert.equal(snapshot.metadata.analyst_note, note);
  assert.equal(snapshot.metadata.analysis_status, "not_estimated");
  assert.equal(snapshot.metadata.analysis_rate_mm_per_year, "");
  assert.equal(snapshot.metadata.analysis_first_finite_date, "2020-01-13");
  assert.equal(snapshot.metadata.analysis_gap_multiplier, 3);
  assert.equal(snapshot.metadata.analysis_days_per_year, 365.25);
  assert.match(evidenceCsv(snapshot), /"'=test,""quoted""/);
  const brief = evidenceBriefing(snapshot);
  assert.ok(brief.includes("Not estimated"));
  assert.ok(brief.includes("not independently validated"));
  assert.ok(brief.includes("&lt;script&gt;"));
  assert.ok(!brief.includes("<script>"));
  assert.throws(() => evidenceSnapshot(dataset, cell, rows, "2020-02-10", generatedAt, { start: "2020-02-11", note }));
  assert.throws(() => evidenceSnapshot(dataset, cell, rows, "2020-02-10", generatedAt, { start: "2020-01-13", note: "x".repeat(1501) }));
});
