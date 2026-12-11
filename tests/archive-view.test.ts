import assert from "node:assert/strict";
import test from "node:test";
import { historySummary, readHistoryResponse, dateLabel, type ArchiveSummary } from "../lib/archive-view";
const dataset: ArchiveSummary = { id: "sample", firstDate: "2020-01-01", lastDate: "2020-04-06", epochs: 3, source: "", reference: "", attribution: "", frame: "" };
const rows = [{ observed_on: "2020-01-01", displacement_mm: 0 }, { observed_on: "2020-01-13", displacement_mm: null }, { observed_on: "2020-04-06", displacement_mm: -2.5 }];
test("date labels support database timestamps and archive dates in UTC", () => {
  assert.equal(dateLabel("2026-12-11T12:54:50.123456+00:00"), "11 Dec 2026");
  assert.equal(dateLabel("2026-12-11T00:30:00+02:00"), "10 Dec 2026");
  assert.equal(dateLabel("2024-02-27"), "27 Feb 2024");
  assert.equal(dateLabel(Date.parse("2024-02-27T23:59:59Z")), "27 Feb 2024");
});
test("chart points retain zero, real elapsed time and missing-value counts", () => {
  const summary = historySummary(rows);
  assert.equal(summary.valid, 2);
  assert.equal(summary.missing, 1);
  assert.equal(summary.longestGapDays, 84);
  assert.equal(summary.points[0].value, 0);
  assert.equal((summary.points[1].timestamp - summary.points[0].timestamp) / 86400000, 96);
  assert.equal(dateLabel("2020-01-01"), "1 Jan 2020");
  assert.equal(historySummary(rows.map(r => ({ ...r, displacement_mm: null }))).last, null);
});
test("client rejects wrong selections, truncated histories, duplicate dates and invalid values", () => {
  const response = { status: "ready", dataset: { id: "sample" }, cell: { cell_id: "r1c1" }, observations: rows };
  assert.deepEqual(readHistoryResponse(response, dataset, "r1c1"), rows);
  const bad = [
    { ...response, dataset: { id: "another-release" } },
    { ...response, cell: { cell_id: "r2c2" } },
    { ...response, observations: rows.slice(0, 2) },
    { ...response, observations: [rows[0], rows[0], rows[2]] },
    { ...response, observations: [rows[0], { ...rows[1], observed_on: "2020-02-31" }, rows[2]] },
    { ...response, observations: [rows[0], { ...rows[1], displacement_mm: Infinity }, rows[2]] },
  ];
  for (const value of bad) assert.throws(() => readHistoryResponse(value, dataset, "r1c1"));
});
