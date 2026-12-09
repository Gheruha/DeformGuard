import type { ArchiveObservation } from "./archive-view";

export const trendPolicy = {
  version: "regional-theil-sen-v1", minValues: 12, minSpanDays: 180,
  gapMultiplier: 3, daysPerYear: 365.25,
} as const;
export const trendNotice = "Exploratory Theil–Sen LOS trend, not a hazard score or a provider velocity product. Display rules are demo defaults, not scientifically calibrated thresholds. Seasonal effects, correlated errors and source-network assumptions remain; no confidence interval is claimed.";
export type ComparisonWindow = "365" | "730" | "all";
const day = 86400000;
const median = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b), middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

export function comparisonStart(firstDate: string, cutoff: string, window: ComparisonWindow) {
  return window === "all" ? firstDate : [firstDate, new Date(Date.parse(cutoff) - Number(window) * day).toISOString().slice(0, 10)].sort().at(-1)!;
}

export function regionalTrend(rows: ArchiveObservation[], start: string, cutoff: string) {
  const selected = rows.filter(row => row.observed_on >= start && row.observed_on <= cutoff);
  const finite = selected.filter((row): row is ArchiveObservation & { displacement_mm: number } => row.displacement_mm !== null);
  const times = finite.map(row => (Date.parse(row.observed_on) - Date.parse(start)) / day);
  const duration = (Date.parse(cutoff) - Date.parse(start)) / day;
  const spanDays = finite.length ? times.at(-1)! - times[0] : 0;
  const cadence = selected.slice(1).map((row, i) => (Date.parse(row.observed_on) - Date.parse(selected[i].observed_on)) / day);
  const medianCadenceDays = cadence.length ? median(cadence) : null;
  // Include missing epochs and window edges, not only gaps between acquisition dates.
  const gaps = finite.length ? [times[0], duration - times.at(-1)!, ...times.slice(1).map((t, i) => t - times[i])] : [duration];
  const longestGapDays = Math.max(0, ...gaps);
  const gapLimitDays = medianCadenceDays === null ? null : trendPolicy.gapMultiplier * medianCadenceDays;
  const reasons: string[] = [];
  if (finite.length < trendPolicy.minValues) reasons.push(`Needs ${trendPolicy.minValues} finite values; found ${finite.length}.`);
  if (spanDays < trendPolicy.minSpanDays) reasons.push(`Needs ${trendPolicy.minSpanDays} days of finite-value coverage; found ${spanDays}.`);
  if (gapLimitDays !== null && longestGapDays > gapLimitDays) reasons.push(`Unobserved interval of ${longestGapDays} days exceeds the ${gapLimitDays}-day display limit (3 × median acquisition spacing).`);
  // Keep the all-pairs calculation bounded for future, denser datasets.
  if (finite.length > 1000) reasons.push("More than 1,000 finite values; this browser estimator requires a bounded analysis service.");
  let rateMmYear: number | null = null, residualMadMm: number | null = null;
  if (!reasons.length) {
    const slopes: number[] = [];
    for (let i = 0; i < finite.length; i++) {
      for (let j = i + 1; j < finite.length; j++) {
        slopes.push((finite[j].displacement_mm - finite[i].displacement_mm) / (times[j] - times[i]));
      }
    }
    const slope = median(slopes);
    const intercept = median(finite.map((row, i) => row.displacement_mm - slope * times[i]));
    rateMmYear = slope * trendPolicy.daysPerYear;
    residualMadMm = median(finite.map((row, i) => Math.abs(row.displacement_mm - intercept - slope * times[i])));
  }
  return { start, cutoff, total: selected.length, valid: finite.length, missing: selected.length - finite.length,
    firstFinite: finite[0]?.observed_on ?? null, lastFinite: finite.at(-1)?.observed_on ?? null,
    spanDays, medianCadenceDays, gapLimitDays, longestGapDays, rateMmYear, residualMadMm, reasons };
}

export type RegionalTrend = ReturnType<typeof regionalTrend>;
export const formatRate = (rate: number | null) => rate === null ? "Not estimated" : `${rate > 0 ? "+" : ""}${rate.toFixed(2)}`;
