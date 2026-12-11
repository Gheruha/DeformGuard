import type { ArchiveCell, ArchiveObservation, ArchiveSummary } from "./archive-view";
import { evidenceSnapshot, validCutoff } from "./evidence-export";
import { trendPolicy } from "./regional-trends";
import type { Json } from "./supabase/database.types";

export const caseStatuses = { draft: "Draft", needs_review: "Needs review", follow_up_planned: "Follow-up planned", closed: "Closed" } as const;
export type CaseStatus = keyof typeof caseStatuses;
export type CaseFields = { title: string; question: string; next_action: string; analyst_note: string; status: CaseStatus; closure_note: string };
export type Investigation = CaseFields & { id: string; owner_id: string; dataset_id: string; cell_id: string; window_start: string; cutoff: string; evidence: Json; revision: number; created_at: string; updated_at: string };
export type CaseSummary = Omit<Investigation, "evidence" | "question" | "next_action" | "analyst_note" | "closure_note">;
export type CaseInsert = Pick<Investigation, "id" | "title" | "question" | "next_action" | "analyst_note" | "dataset_id" | "cell_id" | "window_start" | "cutoff">;
export const caseColumns = "id,owner_id,title,status,dataset_id,cell_id,window_start,cutoff,revision,created_at,updated_at";

export function caseFields(form: FormData): CaseFields {
  const fields = Object.fromEntries(["title","question","next_action","analyst_note","status","closure_note"].map(key => [key, String(form.get(key) ?? "").trim()])) as CaseFields;
  if (!fields.title || fields.title.length > 120 || !fields.question || fields.question.length > 2000 || fields.next_action.length > 2000 || fields.analyst_note.length > 1500 || fields.closure_note.length > 2000 || !Object.hasOwn(caseStatuses, fields.status)) throw new Error("Add a title and investigation question within the displayed limits.");
  if (fields.status === "follow_up_planned" && !fields.next_action) throw new Error("Describe the next action before marking follow-up planned.");
  if (fields.status === "closed" && !fields.closure_note) throw new Error("Add a closure explanation before closing this case.");
  return fields;
}

type CapturedEvidence = { version: 1; analysis_version: string; dataset: ArchiveSummary; cell: ArchiveCell; observations: ArchiveObservation[] };
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
/** Validate stored snapshots before charting or exporting; never silently reinterpret a new method version. */
export function readCaseEvidence(row: Investigation): CapturedEvidence {
  const raw: unknown = row.evidence;
  if (!record(raw) || raw.version !== 1 || raw.analysis_version !== trendPolicy.version || !record(raw.dataset) || !record(raw.cell) || !Array.isArray(raw.observations)) throw new Error("This case's evidence format is unavailable or unsupported.");
  const d = raw.dataset, c = raw.cell, p = d.provenance;
  if (d.id !== row.dataset_id || c.dataset_id !== row.dataset_id || c.cell_id !== row.cell_id || c.mask_passed !== true || !record(p) ||
    !["firstDate","lastDate","source","attribution","reference","frame"].every(k => typeof d[k] === "string") ||
    !["contentSha256","publishedAt","sourceSampleSha256","sourceProduct","licence","processing"].every(k => typeof p[k] === "string") ||
    !Array.isArray(p.limitations) || !p.limitations.every(v => typeof v === "string") ||
    !["west","east","north","south","source_row","source_col"].every(k => typeof c[k] === "number" && Number.isFinite(c[k]))) throw new Error("Saved source metadata does not match the case.");
  const data = raw as unknown as CapturedEvidence;
  if (!validCutoff(row.window_start, data.dataset) || !validCutoff(row.cutoff, data.dataset) || row.window_start > row.cutoff || !data.observations.length || data.observations.length > 10000) throw new Error("Saved evidence has an invalid period.");
  let previous = "";
  for (const point of data.observations) {
    if (!record(point) || typeof point.observed_on !== "string" || !validCutoff(point.observed_on, data.dataset) || point.observed_on < row.window_start || point.observed_on > row.cutoff || point.observed_on <= previous || (point.displacement_mm !== null && (typeof point.displacement_mm !== "number" || !Number.isFinite(point.displacement_mm)))) throw new Error("Saved evidence contains invalid observations.");
    previous = point.observed_on;
  }
  return data;
}

export function caseEvidenceSnapshot(row: Investigation, generatedAt: string) {
  const { dataset, cell, observations } = readCaseEvidence(row);
  const snapshot = evidenceSnapshot(dataset, cell, observations, row.cutoff, generatedAt, { start: row.window_start, note: row.analyst_note });
  Object.assign(snapshot.metadata, { export_version: "deformguard-case-v1", case_id: row.id, case_title: row.title,
    case_status: caseStatuses[row.status], case_question: row.question, case_next_action: row.next_action,
    case_closure_note: row.closure_note, case_revision: row.revision, case_created_at_utc: row.created_at,
    case_updated_at_utc: row.updated_at, case_status_limit: "Workflow status only; not a ground-safety assessment. Closure does not establish safety." });
  return snapshot;
}
