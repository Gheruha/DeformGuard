import { requireAnalyst } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { InvestigationWorkspace } from "@/components/investigations/workspace";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My reports", robots: { index: false, follow: false } };
export default async function Investigations() {
  await requireAnalyst("/investigations");
  return <><SiteHeader dashboard /><main id="main-content" className="page-width min-h-[75vh] py-10"><p className="eyebrow text-primary">FROM EVIDENCE TO FOLLOW-UP</p><h1 className="mt-3 text-3xl font-semibold tracking-tight">My reports</h1><p className="mb-8 mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Keep the question, original evidence and next action together. Reopen a case when new context arrives.</p><InvestigationWorkspace /></main><SiteFooter /></>;
}
