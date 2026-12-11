import type { Tables } from "./supabase/database.types";

export type ArchiveCell = Tables<"measurement_cells">;
export type ArchiveObservation = { observed_on: string; displacement_mm: number | null };
export type ArchiveSummary = {
  id: string; firstDate: string; lastDate: string; epochs: number;
  source: string; attribution: string; reference: string; frame: string;
  provenance?: {
    contentSha256: string; publishedAt: string; sourceSampleSha256: string;
    sourceProduct: string; licence: string; processing: string; limitations: string[];
  };
};

export const dateLabel = (value: string | number) => new Date(typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value)
  .toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function historySummary(observations: ArchiveObservation[]) {
  const valid = observations.filter(o => o.displacement_mm !== null);
  let longestGapDays = 0;
  for (let i = 1; i < observations.length; i++) {
    longestGapDays = Math.max(longestGapDays, (Date.parse(observations[i].observed_on) - Date.parse(observations[i-1].observed_on)) / 86400000);
  }
  return { valid: valid.length, missing: observations.length - valid.length, longestGapDays,
    last: valid.at(-1) ?? null,
    points: valid.map(o => ({ timestamp: Date.parse(`${o.observed_on}T00:00:00Z`), value: o.displacement_mm! })) };
}

/** A delayed response must never attach another cell's history to the selection. */
export function readHistoryResponse(value: unknown, dataset: ArchiveSummary, cellId: string): ArchiveObservation[] {
  if (!value || typeof value !== "object") throw new Error("History unavailable");
  const result = value as { status?: string; dataset?: { id?: string }; cell?: { cell_id?: string }; observations?: ArchiveObservation[] };
  if (result.status !== "ready" || result.dataset?.id !== dataset.id || result.cell?.cell_id !== cellId ||
    !Array.isArray(result.observations) || result.observations.length !== dataset.epochs) throw new Error("History does not match the selected cell");
  const rows = result.observations;
  if (rows.some((o, i) => !o || typeof o.observed_on !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(o.observed_on) ||
    !Number.isFinite(Date.parse(o.observed_on)) ||
    new Date(o.observed_on).toISOString().slice(0, 10) !== o.observed_on ||
    (o.displacement_mm !== null && (typeof o.displacement_mm !== "number" || !Number.isFinite(o.displacement_mm))) ||
    (i > 0 && o.observed_on <= rows[i-1].observed_on)) ||
    rows[0]?.observed_on !== dataset.firstDate || rows.at(-1)?.observed_on !== dataset.lastDate) throw new Error("Incomplete history");
  return rows;
}
