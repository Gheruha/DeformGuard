import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { caseEvidenceSnapshot, caseFields, readCaseEvidence, type Investigation } from "../lib/investigations";
import { evidenceBriefing, evidenceCsv } from "../lib/evidence-export";
import type { Json } from "../lib/supabase/database.types";
const form = (values: Record<string,string>) => { const data=new FormData();for(const [key,value] of Object.entries(values))data.set(key,value);return data; };

test("workflow validation requires a question, planned action and closure reason at the appropriate stage",()=>{
  const base={title:"  Ground movement question  ",question:"What evidence is missing?",status:"draft"};
  assert.equal(caseFields(form(base)).title,"Ground movement question");
  for(const override of ([{question:" "},{title:"x".repeat(121)},{status:"safe"},{status:"follow_up_planned"},{status:"closed"},{analyst_note:"x".repeat(1501)}] as Record<string,string>[]))assert.throws(()=>caseFields(form({...base,...override})));
  assert.equal(caseFields(form({...base,status:"follow_up_planned",next_action:"Obtain independent measurements"})).status,"follow_up_planned");
  assert.equal(caseFields(form({...base,status:"closed",closure_note:"Handed to reviewer; limits remain"})).status,"closed");
});
async function savedCase():Promise<Investigation>{
  const release=JSON.parse(await readFile('data/releases/umka-regional-v1/dataset.json','utf8'));
  const review=JSON.parse(await readFile('data/releases/umka-regional-v1/review.json','utf8'));
  const m=release.manifest;
  return {id:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",owner_id:"11111111-1111-4111-8111-111111111111",title:"Regional review",question:"Does the pattern merit independent measurement?",next_action:"Find local validation data",analyst_note:"No road-level attribution",closure_note:"",status:"needs_review",dataset_id:release.id,cell_id:"r76c206",window_start:"2023-02-27",cutoff:"2024-02-27",revision:2,created_at:"2026-12-11T12:00:00Z",updated_at:"2026-12-11T12:01:00Z",evidence:{version:1,analysis_version:"regional-theil-sen-v1",dataset:{id:release.id,firstDate:m.first_date,lastDate:m.last_date,epochs:m.epoch_count,source:m.catalogue_url,attribution:m.attribution,reference:m.reference_area,frame:m.source_frame,provenance:{contentSha256:review.content_sha256,publishedAt:"2026-12-09T16:46:36Z",sourceSampleSha256:m.source_sample_sha256,sourceProduct:m.source_url,licence:m.licence,processing:m.processing,limitations:m.limitations}},cell:{...release.cells.find((c:{cell_id:string})=>c.cell_id==="r76c206"),dataset_id:release.id},observations:release.observations.filter((r:{cell_id:string;observed_on:string})=>r.cell_id==="r76c206" && r.observed_on>="2023-02-27")}};
}
test("reopened case exports preserve the captured observations and saved workflow revision",async()=>{
  const row=await savedCase();const data=readCaseEvidence(row);assert.equal(data.observations.length,31);
  const snapshot=caseEvidenceSnapshot(row,"2026-12-11T12:05:00Z");
  assert.equal(snapshot.metadata.case_revision,2);assert.equal(snapshot.metadata.case_status,"Needs review");
  assert.ok(Math.abs(snapshot.analysis!.rateMmYear!+16.105290911414407)<1e-10);
  assert.equal(snapshot.metadata.export_version,"deformguard-case-v1");
  assert.ok(evidenceCsv(snapshot).includes(row.question));
  const briefing=evidenceBriefing(snapshot);for(const text of [row.question,row.next_action,row.id,"Investigation briefing","Closure does not establish safety"])assert.ok(briefing.includes(text));
  const edited={...row,title:'<script>alert(1)</script>',analyst_note:'=HYPERLINK("bad")'};
  const changed=caseEvidenceSnapshot(edited,"2026-12-11T12:05:00Z");
  assert.deepEqual(changed.observations,snapshot.observations);assert.deepEqual(changed.analysis,snapshot.analysis);
  assert.ok(!evidenceBriefing(changed).includes('<script>'));assert.ok(evidenceCsv(changed).includes('"\'=HYPERLINK'));
});
test("mismatched evidence, unknown analysis versions and out-of-window measurements fail closed",async()=>{
  const row=await savedCase();const evidence=readCaseEvidence(row);
  const bad=[{...evidence,analysis_version:"unknown"},{...evidence,cell:{...evidence.cell,cell_id:"r1c1"}},{...evidence,observations:[{observed_on:"2025-01-01",displacement_mm:0}]},{...evidence,observations:[evidence.observations[0],evidence.observations[0]]},{...evidence,observations:[{observed_on:"2023-03-04",displacement_mm:"0"}]}];
  for(const value of bad)assert.throws(()=>readCaseEvidence({...row,evidence:value as unknown as Json}));
});
