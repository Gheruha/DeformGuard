import { createClient } from "@supabase/supabase-js";
import { validConfig, type SupabaseConfig } from "./pilot-query";
import type { Database, Tables } from "./supabase/database.types";

type Dataset = Tables<"observation_datasets">;
type Cell = Tables<"measurement_cells">;
type Observation = Pick<Tables<"displacement_observations">,"observed_on" | "displacement_mm">;
type Failure = { status: "not_configured" | "unavailable" | "empty" | "invalid_request" };
export type ObservationCatalog = Failure | { status: "ready"; dataset: Dataset; cells: Cell[] };
export type ObservationHistory = Failure | { status: "ready"; dataset: Dataset; cell: Cell; observations: Observation[] };
const datasetPattern = /^[a-z0-9][a-z0-9-]{0,79}$/;
const cellPattern = /^r[0-9]+c[0-9]+$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
function object(value: unknown): value is Record<string, unknown> { return !!value && typeof value === "object" && !Array.isArray(value); }
function isDataset(d: unknown): d is Dataset {
  if (!object(d) || !object(d.manifest) || !object(d.review)) return false;
  return typeof d.id === "string" && datasetPattern.test(d.id) && d.status === "published" && d.region_id === "umka" &&
    d.manifest.units === "mm" && d.manifest.positive_direction === "toward_satellite" &&
    d.manifest.crs === "EPSG:4326" && d.review.status === "approved_regional_archive" &&
    d.review.content_sha256 === d.content_sha256 && Array.isArray(d.review.blockers) && d.review.blockers.length === 0 &&
    Number.isInteger(d.epoch_count) && Number(d.epoch_count) >= 2 && Number(d.epoch_count) <= 10000 &&
    typeof d.first_date === "string" && datePattern.test(d.first_date) && typeof d.last_date === "string" && datePattern.test(d.last_date);
}
function isCell(c: unknown, dataset: string): c is Cell {
  return object(c) && c.dataset_id === dataset && c.mask_passed === true && typeof c.cell_id === "string" && cellPattern.test(c.cell_id) &&
    [c.west,c.east,c.south,c.north].every(v => typeof v === "number" && Number.isFinite(v)) &&
    Number(c.west) >= -180 && Number(c.east) <= 180 && Number(c.south) >= -90 && Number(c.north) <= 90 &&
    Number(c.west) < Number(c.east) && Number(c.south) < Number(c.north);
}
function connection(config: SupabaseConfig, fetcher: typeof fetch) {
  const url = config.url?.trim(), key = config.publishableKey?.trim();
  if (!url && !key) return "not_configured" as const;
  if (!url || !key || !validConfig(url,key)) return "unavailable" as const;
  return createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    global:{headers: config.accessToken ? { Authorization: `Bearer ${config.accessToken}` } : {}, fetch:(input,init)=>fetcher(input,{...init,cache:"no-store"})}});
}

/** RLS-scoped reads: caller forwards a verified user token; no service key or sample fallback. */
export async function queryObservationCatalog(config: SupabaseConfig, fetcher: typeof fetch = fetch, datasetId?: string): Promise<ObservationCatalog> {
  if (datasetId !== undefined && !datasetPattern.test(datasetId)) return {status:"invalid_request"};
  const client=connection(config,fetcher);
  if (typeof client === "string") return {status:client};
  const signal=AbortSignal.timeout(6000);
  try {
    let query=client.from("observation_datasets").select("*").eq("region_id","umka").eq("status","published");
    if(datasetId) query=query.eq("id",datasetId);
    const result=await query.order("published_at",{ascending:false}).order("id").limit(1).abortSignal(signal).maybeSingle();
    if(result.error) return {status:"unavailable"};
    if(!result.data) return {status:"empty"};
    if(!isDataset(result.data)) return {status:"unavailable"};
    const dataset=result.data;
    const cells=await client.from("measurement_cells").select("*").eq("dataset_id",dataset.id).eq("mask_passed",true).order("cell_id").limit(1000).abortSignal(signal);
    if(cells.error || !cells.data || !cells.data.length || !cells.data.every(c=>isCell(c,dataset.id))) return {status:"unavailable"};
    return {status:"ready",dataset,cells:cells.data};
  } catch { return {status:"unavailable"}; }
}

export async function queryObservationHistory(config: SupabaseConfig, datasetId: string, cellId: string, fetcher: typeof fetch = fetch): Promise<ObservationHistory> {
  if(!datasetPattern.test(datasetId) || !cellPattern.test(cellId)) return {status:"invalid_request"};
  const catalog=await queryObservationCatalog(config,fetcher,datasetId);
  if(catalog.status !== "ready") return catalog;
  const cell=catalog.cells.find(c=>c.cell_id===cellId);
  if(!cell) return {status:"empty"};
  const client=connection(config,fetcher);
  if(typeof client === "string") return {status:client};
  const signal=AbortSignal.timeout(6000), observations: Observation[]=[];
  try {
    for(let offset=0;offset<catalog.dataset.epoch_count;offset+=1000) {
      const page=await client.from("displacement_observations").select("observed_on,displacement_mm")
        .eq("dataset_id",datasetId).eq("cell_id",cellId).order("observed_on")
        .range(offset,Math.min(offset+999,catalog.dataset.epoch_count-1)).abortSignal(signal);
      if(page.error || !page.data) return {status:"unavailable"};
      observations.push(...page.data);
    }
    if(observations.length !== catalog.dataset.epoch_count ||
      observations.some((o,i)=> !datePattern.test(o.observed_on) ||
        (o.displacement_mm !== null && (typeof o.displacement_mm !== "number" || !Number.isFinite(o.displacement_mm))) ||
        (i>0 && o.observed_on<=observations[i-1].observed_on)) ||
      observations[0].observed_on!==catalog.dataset.first_date || observations.at(-1)?.observed_on!==catalog.dataset.last_date) return {status:"unavailable"};
    return {status:"ready",dataset:catalog.dataset,cell,observations};
  } catch { return {status:"unavailable"}; }
}
