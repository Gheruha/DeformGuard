"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderPlus } from "lucide-react";
import { useAnalyst } from "./auth-provider";
import { AuthPanel, PasswordRecovery } from "./auth-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { caseFields } from "@/lib/investigations";
import { createInvestigation } from "@/lib/investigation-store";
import { dateLabel } from "@/lib/archive-view";

export function CreateCase({ datasetId, cellId, start, cutoff, note, enabled }: { datasetId: string; cellId: string; start: string; cutoff: string; note: string; enabled: boolean }) {
  const [open,setOpen]=useState(false), {user,recovery}=useAnalyst();
  return <section className="mt-6 rounded-xl border bg-muted/25 p-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-semibold">Turn this evidence into an investigation</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Save a private case with its original measurements, question and next action.</p></div><Button variant="outline" disabled={!enabled} onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="create-case-panel"><FolderPlus aria-hidden="true" />{open ? "Hide case form" : "Create investigation"}</Button></div>
    {open ? <div id="create-case-panel" className="mt-6 border-t pt-6">{recovery ? <PasswordRecovery /> : user ? <CaseForm key={`${user.id}:${datasetId}:${cellId}:${start}:${cutoff}`} datasetId={datasetId} cellId={cellId} start={start} cutoff={cutoff} note={note} /> : <AuthPanel />}</div> : null}
  </section>;
}
function CaseForm({datasetId,cellId,start,cutoff,note}:{datasetId:string;cellId:string;start:string;cutoff:string;note:string}) {
  const router=useRouter(); const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const [requestId]=useState(()=>crypto.randomUUID());
  return <form className="space-y-4" onSubmit={async event=>{
    event.preventDefault(); const values=new FormData(event.currentTarget); values.set("status","draft"); setBusy(true);setMessage("");
    try { const fields=caseFields(values); const id=await createInvestigation({id:requestId,dataset_id:datasetId,cell_id:cellId,window_start:start,cutoff,title:fields.title,question:fields.question,next_action:fields.next_action,analyst_note:fields.analyst_note}); router.push(`/investigations/${id}`); }
    catch(error){setMessage(error instanceof Error ? error.message : "Unable to save the case.");setBusy(false);}
  }}>
    <p className="text-xs text-muted-foreground">Evidence to preserve: {cellId} · {dateLabel(start)} — {dateLabel(cutoff)}. New cases start as Draft.</p>
    <fieldset disabled={busy} className="space-y-4">
      <label className="block text-sm font-medium">Case title<Input name="title" defaultValue={`Regional movement review · ${cellId}`} required maxLength={120} className="mt-2" /></label>
      <label className="block text-sm font-medium">Investigation question<Textarea name="question" required maxLength={2000} className="mt-2" placeholder="What needs checking, and why does this evidence warrant a closer look?" /></label>
      <label className="block text-sm font-medium">Next action<Textarea name="next_action" maxLength={2000} className="mt-2" placeholder="Which measurement, document or field check would help answer the question?" /></label>
      <label className="block text-sm font-medium">Analyst note<Textarea name="analyst_note" maxLength={1500} defaultValue={note} className="mt-2" /></label>
      <Button type="submit"><FolderPlus aria-hidden="true" />{busy ? "Saving case…" : "Save investigation"}</Button>
    </fieldset><p role="status" className="text-sm text-muted-foreground">{message}</p>
  </form>;
}
