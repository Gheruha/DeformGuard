"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, FolderOpen, LogOut, RefreshCw } from "lucide-react";
import { useAnalyst } from "./auth-provider";
import { AuthPanel, PasswordRecovery } from "./auth-panel";
import { CaseDetail } from "./case-detail";
import { browserDatabase } from "@/lib/supabase/browser";
import { listInvestigations } from "@/lib/investigation-store";
import { caseStatuses, type CaseSummary } from "@/lib/investigations";
import { dateLabel } from "@/lib/archive-view";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export function InvestigationWorkspace({id}:{id?:string}) {
  const {user,ready,recovery}=useAnalyst(); const [error,setError]=useState("");
  if(!ready) return <p role="status">Checking analyst session…</p>;
  if(recovery) return <Card><CardContent><PasswordRecovery /></CardContent></Card>;
  if(!user) return <Card className="py-8"><CardContent><AuthPanel /></CardContent></Card>;
  return <div key={user.id}>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-sm"><p className="break-all text-muted-foreground">Private to {user.email ?? "your account"}</p><Button variant="ghost" onClick={async()=>{try{const result=await browserDatabase()!.auth.signOut({scope:"local"});if(result.error)throw result.error;window.location.replace("/");}catch{setError("Could not sign out. Please try again.");}}}><LogOut aria-hidden="true" />Sign out</Button></div>
    {error ? <p role="alert" className="mb-4 text-sm">{error}</p> : null}
    {id ? <CaseDetail key={`${user.id}:${id}`} id={id} owner={user.id} /> : <CaseList owner={user.id} />}
  </div>;
}
function CaseList({owner}:{owner:string}) {
  const [page,setPage]=useState(0),[attempt,setAttempt]=useState(0);
  const [state,setState]=useState<{page:number;attempt:number;rows:CaseSummary[];total:number;error?:string}|null>(null);
  const current=state?.page===page && state.attempt===attempt ? state : null;
  useEffect(()=>{const controller=new AbortController(); void listInvestigations(owner,page,controller.signal).then(result=>{if(!controller.signal.aborted)setState({page,attempt,...result});}).catch(()=>{if(!controller.signal.aborted)setState({page,attempt,rows:[],total:0,error:"Cases could not be loaded. Please retry."});});return ()=>controller.abort();},[owner,page,attempt]);
  return <>
    <div className="mb-5 flex flex-wrap justify-between gap-3"><p className="text-sm text-muted-foreground">Workflow status tracks your investigation, not ground safety.</p><Button asChild size="sm"><Link href="/dashboard"><FolderOpen aria-hidden="true" />Explore evidence to create a case</Link></Button></div>
    {!current ? <p role="status">Loading saved cases…</p> : current.error ? <Card><CardContent><p role="alert">{current.error}</p><Button className="mt-4" variant="outline" onClick={()=>setAttempt(n=>n+1)}><RefreshCw aria-hidden="true" />Retry cases</Button></CardContent></Card> : <>
      {!current.rows.length ? <Card className="py-10 text-center"><CardContent><FolderOpen aria-hidden="true" className="mx-auto mb-4 size-8 text-primary" /><h2 className="text-xl font-semibold">{page ? "No cases on this page" : "Your first investigation starts with evidence"}</h2><p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">Select a cell and time period in the archive, then choose Create investigation. The original measurements and source will stay attached to the case.</p></CardContent></Card> : <div className="grid gap-4 md:grid-cols-2">{current.rows.map(row=><Card key={row.id} className="shadow-none"><CardContent><div className="mb-4 flex flex-wrap justify-between gap-2"><Badge variant="secondary">{caseStatuses[row.status]}</Badge><span className="text-xs text-muted-foreground">Revision {row.revision}</span></div><h2 className="text-lg font-semibold"><Link className="underline-offset-4 hover:underline" href={`/investigations/${row.id}`}>{row.title}</Link></h2><p className="mt-3 text-sm text-muted-foreground">Cell {row.cell_id} · {dateLabel(row.window_start)} — {dateLabel(row.cutoff)}</p><p className="mt-2 text-xs text-muted-foreground">Updated {dateLabel(row.updated_at)}</p><Button asChild variant="ghost" size="sm" className="mt-4"><Link href={`/investigations/${row.id}`}>Open investigation<ArrowRight aria-hidden="true" /></Link></Button></CardContent></Card>)}</div>}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{current.total} saved cases · Page {page+1}</p><div className="flex gap-2"><Button variant="outline" disabled={page===0} onClick={()=>setPage(n=>n-1)}><ArrowLeft aria-hidden="true" />Previous</Button><Button variant="outline" disabled={(page+1)*20>=current.total} onClick={()=>setPage(n=>n+1)}>Next<ArrowRight aria-hidden="true" /></Button></div></div>
    </>}
  </>;
}
