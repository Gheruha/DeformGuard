import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { queryObservationCatalog, queryObservationHistory } from "../lib/observation-query";

const config={url:"https://example.supabase.co",publishableKey:"sb_publishable_test"};
async function fixture() {
  const payload=JSON.parse(await readFile("data/releases/umka-regional-v1/dataset.json","utf8"));
  const review=JSON.parse(await readFile("data/releases/umka-regional-v1/review.json","utf8"));
  const dataset={id:payload.id,region_id:"umka",manifest:payload.manifest,review,status:"published",content_sha256:review.content_sha256,
    epoch_count:356,first_date:payload.manifest.first_date,last_date:payload.manifest.last_date};
  const cells=payload.cells.map((c: object)=>({...c,dataset_id:payload.id}));
  return {payload,dataset,cells};
}

test("observation reads distinguish missing configuration, empty archives, failures and invalid input",async()=>{
  const noFetch: typeof fetch=async()=>{throw new Error("must not fetch");};
  assert.equal((await queryObservationCatalog({},noFetch)).status,"not_configured");
  assert.equal((await queryObservationCatalog({...config,publishableKey:"sb_secret_forbidden"},noFetch)).status,"unavailable");
  assert.equal((await queryObservationHistory(config,"bad/id","r76c206",noFetch)).status,"invalid_request");
  assert.equal((await queryObservationCatalog(config,async()=>Response.json(null))).status,"empty");
  assert.equal((await queryObservationCatalog(config,async()=>Response.json({error:"private diagnostic"},{status:400}))).status,"unavailable");
});

test("history keeps the selected release, missing values and dates; rejects masked and incomplete data",async()=>{
  const {payload,dataset,cells}=await fixture();
  const history=payload.observations.filter((o:{cell_id:string})=>o.cell_id==="r76c206");
  const requests: string[]=[];
  const fetcher: typeof fetch=async(input,init)=>{
    const url=new URL(String(input)); requests.push(url.pathname);
    assert.equal(init?.cache,"no-store"); assert.ok(init?.signal);
    if(url.pathname.endsWith("observation_datasets")) {
      assert.equal(url.searchParams.get("id"),`eq.${dataset.id}`);
      assert.equal(url.searchParams.get("status"),"eq.published");
      return Response.json(dataset);
    }
    if(url.pathname.endsWith("measurement_cells")) return Response.json(cells);
    assert.equal(url.searchParams.get("dataset_id"),`eq.${dataset.id}`);
    assert.equal(url.searchParams.get("cell_id"),"eq.r76c206");
    return Response.json(history);
  };
  const result=await queryObservationHistory(config,dataset.id,"r76c206",fetcher);
  assert.equal(result.status,"ready");
  if(result.status==="ready") {
    assert.equal(result.observations.length,356);
    assert.equal(result.observations.filter(o=>o.displacement_mm===null).length,9);
  }
  assert.equal(requests.length,3);
  cells[0].mask_passed=false;
  assert.equal((await queryObservationHistory(config,dataset.id,"r76c206",fetcher)).status,"unavailable");
  cells[0].mask_passed=true;
  history.pop();
  assert.equal((await queryObservationHistory(config,dataset.id,"r76c206",fetcher)).status,"unavailable");
});

test("histories paginate past the Data API default row limit",async()=>{
  const {dataset,cells}=await fixture();
  const rows=Array.from({length:1001},(_,i)=>({observed_on:new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10),displacement_mm:i}));
  dataset.epoch_count=1001; dataset.first_date=rows[0].observed_on; dataset.last_date=rows.at(-1)!.observed_on;
  let pages=0;
  const result=await queryObservationHistory(config,dataset.id,"r76c206",async(input)=>{
    const url=new URL(String(input));
    if(url.pathname.endsWith("observation_datasets")) return Response.json(dataset);
    if(url.pathname.endsWith("measurement_cells")) return Response.json(cells);
    pages++;
    const start=Number(url.searchParams.get("offset") ?? 0),limit=Number(url.searchParams.get("limit"));
    return Response.json(rows.slice(start,start+limit));
  });
  assert.equal(result.status,"ready"); assert.equal(pages,2);
});

test("server observation reads forward the verified user's token", async () => {
  let requested = false;
  await queryObservationCatalog({ ...config, accessToken: "verified-test-token" }, async (_input, init) => {
    requested = true;
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("authorization"), "Bearer verified-test-token");
    assert.equal(headers.get("apikey"), config.publishableKey);
    return Response.json(null);
  });
  assert.equal(requested, true);
});
