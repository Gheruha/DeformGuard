import assert from "node:assert/strict";
import test from "node:test";
import { createInvestigation, updateInvestigation } from "../lib/investigation-store";
import type { CaseFields, CaseInsert } from "../lib/investigations";

test("case writes keep the creation UUID and enforce owner/revision filters on conflict",async()=>{
  const originalFetch=globalThis.fetch;
  process.env.NEXT_PUBLIC_SUPABASE_URL="https://case-store.example.test";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_test";
  const id="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", owner="11111111-1111-4111-8111-111111111111";
  const requests:{url:URL;method:string;body:unknown}[]=[];
  const replies=[Response.json({code:"23505",message:"duplicate"},{status:409}),Response.json({id}),Response.json(null),Response.json({id,revision:3})];
  globalThis.fetch=async(input,init)=>{
    const url=new URL(String(input));assert.equal(url.hostname,"case-store.example.test");
    requests.push({url,method:init?.method??"GET",body:init?.body?JSON.parse(String(init.body)):null});
    const response=replies.shift();assert.ok(response,"Unexpected request");return response;
  };
  try {
    const input:CaseInsert={id,title:"Review",question:"What needs checking?",next_action:"",analyst_note:"",dataset_id:"archive",cell_id:"r1c1",window_start:"2020-01-01",cutoff:"2020-12-31"};
    assert.equal(await createInvestigation(input),id);
    assert.deepEqual(requests[0].body,input);assert.equal(requests[1].url.searchParams.get("id"),`eq.${id}`);
    const fields:CaseFields={title:"Review",question:"Question",next_action:"",analyst_note:"Update",status:"needs_review",closure_note:""};
    await assert.rejects(updateInvestigation(id,owner,1,fields),/changed in another window/);
    assert.equal(requests[2].url.searchParams.get("owner_id"),`eq.${owner}`);
    assert.equal(requests[2].url.searchParams.get("revision"),"eq.1");
    assert.deepEqual(requests[2].body,fields);
    assert.equal((await updateInvestigation(id,owner,2,fields)).revision,3);
    assert.equal(requests[3].url.searchParams.get("revision"),"eq.2");
  } finally {globalThis.fetch=originalFetch;}
});
