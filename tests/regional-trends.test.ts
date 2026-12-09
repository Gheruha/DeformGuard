import assert from "node:assert/strict";
import test from "node:test";
import { comparisonStart, regionalTrend } from "../lib/regional-trends";
import type { ArchiveObservation } from "../lib/archive-view";
const date = (days: number) => new Date(Date.UTC(2020, 0, 1) + days * 86400000).toISOString().slice(0, 10);
const series = (days: number[], slope = 0.1): ArchiveObservation[] => days.map(day => ({ observed_on: date(day), displacement_mm: 30 + day * slope }));
const days = Array.from({ length: 19 }, (_, i) => i * 12);

test("Theil–Sen uses elapsed days, preserves direction/zero, and resists an isolated outlier", () => {
  const irregular = days.map((d, i) => d + (i % 3));
  for (const slope of [-0.1, 0, 0.1]) {
    const rows = series(irregular, slope);
    rows[8].displacement_mm! += 900;
    const fit = regionalTrend(rows, date(0), date(216));
    assert.deepEqual(fit.reasons, []);
    assert.ok(Math.abs(fit.rateMmYear! - slope * 365.25) < 1e-10);
    assert.ok(fit.residualMadMm! < 1e-10);
  }
});

test("window bounds are inclusive; future and earlier values cannot alter the estimate", () => {
  const rows = series(days);
  const fitted = regionalTrend(rows, date(0), date(216));
  assert.deepEqual(regionalTrend([{ observed_on: date(-1), displacement_mm: 1e9 }, ...rows, { observed_on: date(217), displacement_mm: -1e9 }], date(0), date(216)), fitted);
  assert.equal(fitted.valid, 19);
  assert.equal(comparisonStart("2016-01-28", "2024-02-27", "365"), "2023-02-27");
  assert.equal(comparisonStart("2020-01-01", "2020-01-15", "730"), "2020-01-01");
  assert.equal(comparisonStart("2016-01-28", "2024-02-27", "all"), "2016-01-28");
});

test("missing runs and unobserved window edges withhold rates, including trailing nulls", () => {
  const rows = series(days);
  rows[5].displacement_mm = rows[6].displacement_mm = rows[7].displacement_mm = null;
  const fit = regionalTrend(rows, date(0), date(216));
  assert.equal(fit.missing, 3);
  assert.equal(fit.longestGapDays, 48);
  assert.equal(fit.gapLimitDays, 36);
  assert.equal(fit.rateMmYear, null);
  assert.match(fit.reasons.join(" "), /48 days/);
  assert.equal(regionalTrend(series(days), date(-37), date(216)).rateMmYear, null);
  assert.equal(regionalTrend(series(days), date(0), date(253)).rateMmYear, null);
  assert.notEqual(regionalTrend(series(days), date(-36), date(252)).rateMmYear, null);
  const tail = series(days).map((r, i) => i >= 15 ? { ...r, displacement_mm: null } : r);
  assert.equal(regionalTrend(tail, date(0), date(216)).longestGapDays, 48);
});

test("minimum coverage, empty and missing-only windows never masquerade as zero trends", () => {
  const short = regionalTrend(series(days.slice(0, 12)), date(0), date(132));
  assert.equal(short.rateMmYear, null);
  assert.match(short.reasons.join(" "), /180 days/);
  const tooFew = regionalTrend(series(Array.from({ length: 11 }, (_, i) => i * 20)), date(0), date(200));
  assert.equal(tooFew.rateMmYear, null);
  assert.match(tooFew.reasons.join(" "), /12 finite/);
  assert.notEqual(regionalTrend(series(Array.from({ length: 16 }, (_, i) => i * 12)), date(0), date(180)).rateMmYear, null);
  for (const rows of [[], series(days).map(r => ({ ...r, displacement_mm: null }))]) {
    const fit = regionalTrend(rows, date(0), date(216));
    assert.equal(fit.rateMmYear, null);
    assert.equal(fit.residualMadMm, null);
    assert.equal(fit.firstFinite, null);
    assert.equal(fit.longestGapDays, 216);
  }
});

test("reviewed nine-cell release yields bounded yearly estimates and rejects its two-year gap", async () => {
  const { readFile } = await import("node:fs/promises");
  const data = JSON.parse(await readFile("data/releases/umka-regional-v1/dataset.json", "utf8")) as {
    cells: { cell_id: string }[]; observations: (ArchiveObservation & { cell_id: string })[];
  };
  // Independently calculated with Python statistics.median over actual elapsed days.
  const rates = [-5.393527830348295, -7.668186639917309, -11.01765829537596, -6.438118981463568, -16.105290911414407, -12.388217158317566, -2.035564749329178, -22.384047608626517, -14.850164816493079];
  data.cells.forEach((cell, index) => {
    const rows = data.observations.filter(r => r.cell_id === cell.cell_id);
    const year = regionalTrend(rows, "2023-02-27", "2024-02-27");
    assert.equal(year.total, 31);
    assert.equal(year.missing, index === 3 ? 1 : 0);
    assert.equal(year.spanDays, 360);
    assert.ok(Math.abs(year.rateMmYear! - rates[index]) < 1e-10);
    const twoYears = regionalTrend(rows, "2022-02-27", "2024-02-27");
    assert.equal(twoYears.longestGapDays, 96);
    assert.equal(twoYears.rateMmYear, null);
  });
});
