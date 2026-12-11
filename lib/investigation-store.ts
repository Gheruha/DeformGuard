import { browserDatabase } from "./supabase/browser";
import { caseColumns, type CaseFields, type CaseInsert } from "./investigations";

function database() { const db = browserDatabase(); if (!db) throw new Error("Saved investigations are unavailable."); return db; }
export async function createInvestigation(input: CaseInsert) {
  const db = database();
  const { data, error } = await db.from("investigations").insert(input).select("id").single();
  if (!error) return data.id;
  // Reuse a form's UUID after ambiguous network failures; never create duplicate cases on retry.
  if (error.code === "23505") {
    const existing = await db.from("investigations").select("id").eq("id", input.id).single();
    if (!existing.error) return existing.data.id;
  }
  throw new Error("Case creation could not be confirmed. Your draft is still here. Retry to check or complete the same case.");
}
export async function listInvestigations(owner: string, page: number, signal: AbortSignal) {
  const result = await database().from("investigations").select(caseColumns, { count: "exact" }).eq("owner_id", owner).order("updated_at", { ascending: false }).order("id").range(page * 20, page * 20 + 19).abortSignal(signal);
  if (result.error) throw new Error("Cases could not be loaded. Please retry.");
  return { rows: result.data, total: result.count ?? 0 };
}
export async function getInvestigation(id: string, owner: string, signal?: AbortSignal) {
  let query = database().from("investigations").select("*").eq("id", id).eq("owner_id", owner);
  if (signal) query = query.abortSignal(signal);
  const result = await query.maybeSingle();
  if (result.error) throw new Error("The case could not be loaded. Please retry.");
  return result.data;
}
export async function updateInvestigation(id: string, owner: string, revision: number, fields: CaseFields) {
  const result = await database().from("investigations").update(fields).eq("id", id).eq("owner_id", owner).eq("revision", revision).select("*").maybeSingle();
  if (result.error) throw new Error("Save could not be confirmed. Your edits are still here. Reload the saved case before retrying if the connection was interrupted.");
  if (!result.data) throw new Error("This case changed in another window or is no longer available. Copy your edits, then reload the saved case before trying again.");
  return result.data;
}
