import { requireAnalyst } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { InvestigationWorkspace } from "@/components/investigations/workspace";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Investigation case", robots: { index: false, follow: false } };
export default async function Investigation({ params }: { params: Promise<{id:string}> }) {
  const {id}=await params;
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))notFound();
  await requireAnalyst(`/investigations/${id}`);
  return <><SiteHeader dashboard /><main id="main-content" className="page-width min-h-[75vh] py-10"><InvestigationWorkspace id={id} /></main><SiteFooter /></>;
}
