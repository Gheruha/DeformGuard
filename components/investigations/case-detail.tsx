"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Download, FileText, LockKeyhole, RefreshCw, Save } from "lucide-react";
import { getInvestigation, updateInvestigation } from "@/lib/investigation-store";
import { caseEvidenceSnapshot, caseFields, caseStatuses, readCaseEvidence, type Investigation } from "@/lib/investigations";
import { dateLabel } from "@/lib/archive-view";
import { formatRate } from "@/lib/regional-trends";
import { evidenceBriefing, evidenceCsv } from "@/lib/evidence-export";
import { downloadFile } from "@/lib/browser-download";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HistoryTable } from "@/components/archive/history-table";
const HistoryChart = dynamic(()=>import("@/components/archive/history-chart"),{ssr:false});

export function CaseDetail({id,owner}:{id:string;owner:string}) {
  const [attempt,setAttempt]=useState(0);
  const [state,setState]=useState<{attempt:number;row:Investigation|null;error?:string}|null>(null);
  const current=state?.attempt===attempt ? state : null;
  useEffect(()=>{const controller=new AbortController();void getInvestigation(id,owner,controller.signal).then(row=>{if(!controller.signal.aborted)setState({attempt,row});}).catch(()=>{if(!controller.signal.aborted)setState({attempt,row:null,error:"The case could not be loaded. Please retry."});});return()=>controller.abort();},[id,owner,attempt]);
  if(!current)return <p role="status">Loading investigation…</p>;
  if(!current.row)return <Card><CardContent><h1 className="text-xl font-semibold">{current.error ? "Case temporarily unavailable" : "Case not found"}</h1><p className="mt-3 text-sm text-muted-foreground">{current.error ?? "It may belong to another account. Only the case owner can open it."}</p><div className="mt-5 flex gap-3"><Button asChild variant="outline"><Link href="/investigations">Your investigations</Link></Button>{current.error ? <Button onClick={()=>setAttempt(n=>n+1)}>Retry case</Button> : null}</div></CardContent></Card>;
  return <CaseEditor key={`${current.row.id}:${current.row.revision}`} row={current.row} onSaved={row=>setState({attempt,row})} onReload={()=>setAttempt(n=>n+1)} />;
}
function CaseEditor({row,onSaved,onReload}:{row:Investigation;onSaved:(row:Investigation)=>void;onReload:()=>void}) {
  const [busy,setBusy]=useState(false),[dirty,setDirty]=useState(false),[message,setMessage]=useState("");
  const captured=useMemo(()=>{try{return {data:readCaseEvidence(row),snapshot:caseEvidenceSnapshot(row,new Date().toISOString())};}catch{return null;}},[row]);
  useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty]);
  const mayLeave=()=>!dirty || window.confirm("Discard your unsaved edits and leave this version?");
  function exportFile(format:"csv"|"html") {
    try {const snapshot=caseEvidenceSnapshot(row,new Date().toISOString());downloadFile(format==="csv"?evidenceCsv(snapshot):evidenceBriefing(snapshot),format==="csv"?"text/csv;charset=utf-8":"text/html;charset=utf-8",`deformguard-case-${row.id}-r${row.revision}.${format}`);setMessage("Download prepared from the saved case revision.");}catch{setMessage("The saved evidence could not be exported.");}
  }
  return <>
    <Button asChild variant="ghost" className="mb-5"><Link href="/investigations" onClick={event=>{if(!mayLeave())event.preventDefault();}}><ArrowLeft aria-hidden="true" />Your investigations</Link></Button>
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow text-primary">INVESTIGATION CASE</p><h1 className="mt-3 break-words text-3xl font-semibold tracking-tight">{row.title}</h1><p className="mt-3 text-sm text-muted-foreground">Cell {row.cell_id} · {dateLabel(row.window_start)} — {dateLabel(row.cutoff)}</p></div><Badge variant="secondary">{caseStatuses[row.status]}</Badge></div>
    <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
      <Card className="min-w-0 shadow-none"><CardHeader><CardTitle>Question and follow-up</CardTitle><p className="text-xs leading-5 text-muted-foreground">Saved revision {row.revision} · Updated {new Date(row.updated_at).toLocaleString("en-GB")}<br />Status describes your workflow. Closing a case does not establish safety.</p></CardHeader><CardContent>
        <form className="space-y-5" onChange={()=>setDirty(true)} onSubmit={async event=>{event.preventDefault();setBusy(true);setMessage("");try{const fields=caseFields(new FormData(event.currentTarget));const saved=await updateInvestigation(row.id,row.owner_id,row.revision,fields);setDirty(false);onSaved(saved);}catch(error){setMessage(error instanceof Error?error.message:"Unable to save edits.");}finally{setBusy(false);}}}>
          <fieldset disabled={busy} className="space-y-5">
            <label className="block text-sm font-medium">Case title<Input name="title" defaultValue={row.title} required maxLength={120} className="mt-2" /></label>
            <label className="block text-sm font-medium">Investigation question<Textarea name="question" defaultValue={row.question} required maxLength={2000} className="mt-2" rows={4} /></label>
            <div className="text-sm font-medium"><p id="case-status-label">Workflow status</p><Select name="status" defaultValue={row.status} onValueChange={()=>setDirty(true)} disabled={busy}><SelectTrigger aria-labelledby="case-status-label" className="mt-2 w-full"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(caseStatuses).map(([key,label])=><SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select></div>
            <label className="block text-sm font-medium">Next action<Textarea name="next_action" defaultValue={row.next_action} maxLength={2000} className="mt-2" rows={3} /><span className="mt-1 block text-xs text-muted-foreground">Required when follow-up is planned.</span></label>
            <label className="block text-sm font-medium">Analyst note<Textarea name="analyst_note" defaultValue={row.analyst_note} maxLength={1500} className="mt-2" rows={4} /></label>
            <label className="block text-sm font-medium">Closure explanation<Textarea name="closure_note" defaultValue={row.closure_note} maxLength={2000} className="mt-2" rows={3} /><span className="mt-1 block text-xs text-muted-foreground">Required to close. Describe the outcome and unresolved limitations.</span></label>
            <div className="flex flex-wrap gap-2"><Button type="submit" disabled={!dirty}><Save aria-hidden="true" />{busy?"Saving…":"Save changes"}</Button><Button type="button" variant="outline" onClick={()=>{if(mayLeave())onReload();}}><RefreshCw aria-hidden="true" />Reload saved case</Button></div>
          </fieldset>
          <p role="status" className="text-sm text-muted-foreground">{message || (dirty?"Unsaved edits. Save before exporting or leaving this case.":"All displayed case fields are saved.")}</p>
        </form>
      </CardContent></Card>
      <div className="min-w-0 space-y-6">
        <Card className="shadow-none"><CardHeader><CardTitle className="flex items-center gap-2"><LockKeyhole aria-hidden="true" className="size-4 text-primary" />Evidence captured at creation</CardTitle><p className="text-xs leading-5 text-muted-foreground">Original measurements and source preserved on {dateLabel(row.created_at)}. Edits to the case do not alter this snapshot.</p></CardHeader><CardContent>
          {!captured ? <p role="alert" className="text-sm">The stored evidence format could not be read. Case notes remain available, but charts and exports are disabled.</p> : <>
            <div className="mb-5 grid grid-cols-2 gap-3 rounded-xl bg-muted/50 p-4"><div><p className="text-xs text-muted-foreground">Exploratory LOS trend</p><p className="mt-2 text-xl font-semibold">{formatRate(captured.snapshot.analysis!.rateMmYear)}</p><p className="text-xs text-muted-foreground">{captured.snapshot.analysis!.rateMmYear===null?"Coverage rules not met":"mm/year · not a hazard score"}</p></div><div><p className="text-xs text-muted-foreground">Finite / acquisition dates</p><p className="mt-2 text-xl font-semibold">{captured.snapshot.summary.valid} / {captured.data.observations.length}</p><p className="text-xs text-muted-foreground">{captured.snapshot.summary.missing} missing</p></div></div>
            {captured.snapshot.analysis!.reasons.length ? <p className="mb-4 text-xs leading-5 text-muted-foreground">{captured.snapshot.analysis!.reasons.join(" ")}</p> : null}
            <Tabs defaultValue="chart"><TabsList aria-label="Saved evidence view"><TabsTrigger value="chart">Chart</TabsTrigger><TabsTrigger value="table">Table</TabsTrigger></TabsList><TabsContent value="chart">{captured.snapshot.summary.valid>1?<HistoryChart observations={captured.data.observations} />:<p className="py-10 text-sm text-muted-foreground">Insufficient finite values for a time-series chart. Open Table for the preserved observations.</p>}</TabsContent><TabsContent value="table"><HistoryTable observations={captured.data.observations} /></TabsContent></Tabs>
            <details className="mt-4 border-t pt-4 text-xs leading-5 text-muted-foreground"><summary className="cursor-pointer font-medium text-foreground">Source and interpretation</summary><p className="mt-3">{captured.data.dataset.attribution}</p><p className="mt-2">{captured.data.dataset.provenance!.processing}</p><p className="mt-2">Approximately 1 km cells, single-track LOS. These estimates do not identify individual road movements or establish safety. Provider quality covers the full archive.</p><p className="mt-2 break-all">Dataset {row.dataset_id}<br />Content SHA-256: {captured.data.dataset.provenance!.contentSha256}<br />Analysis: {captured.data.analysis_version}</p></details>
          </>}
        </CardContent></Card>
        <Card className="shadow-none"><CardContent><h2 className="font-semibold">Export the investigation</h2><p className="mb-4 mt-2 text-xs leading-5 text-muted-foreground">Saved revision {row.revision}, question, next action, status, note and captured evidence. The briefing opens as a printable HTML document.</p><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!captured||dirty||busy} onClick={()=>exportFile("csv")}><Download aria-hidden="true" />Case CSV</Button><Button disabled={!captured||dirty||busy} onClick={()=>exportFile("html")}><FileText aria-hidden="true" />Case briefing</Button></div></CardContent></Card>
      </div>
    </div>
  </>;
}
