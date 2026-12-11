import Link from "next/link";
import { requireAnalyst, observationConfig } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { CalendarDays, Database, Layers3, MapPin, Satellite, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { RefreshStatus } from "@/components/refresh-status";
import { ArchiveExplorer } from "@/components/archive/explorer";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { getPilotStatus } from "@/lib/pilot";
import { queryObservationCatalog } from "@/lib/observation-query";
import { dateLabel, type ArchiveSummary } from "@/lib/archive-view";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Umka regional archive",
  robots: { index: false, follow: false },
  description: "Explore native satellite measurement cells near Umka, their historical displacement estimates, missing values and source quality.",
};

export default async function Dashboard() {
  const session = await requireAnalyst("/dashboard");
  const [pilot, archive] = await Promise.all([
    getPilotStatus(),
    queryObservationCatalog(observationConfig(session.accessToken)),
  ]);
  let dataset: ArchiveSummary | null = null;
  if (archive.status === "ready") {
    const manifest = archive.dataset.manifest;
    const value = (key: string, fallback: string) => {
      const field = typeof manifest === "object" && !Array.isArray(manifest) ? manifest[key] : null;
      return typeof field === "string" ? field : fallback;
    };
    dataset = {
      id: archive.dataset.id, firstDate: archive.dataset.first_date, lastDate: archive.dataset.last_date, epochs: archive.dataset.epoch_count,
      source: value("catalogue_url", "https://catalogue.ceda.ac.uk/uuid/5c8a8297aed24118b23440f6742b860e/"),
      attribution: value("attribution", "Elliott et al. (2026), AHB dataset, NERC EDS CEDA"),
      reference: value("reference_area", "Not supplied"), frame: value("source_frame", "Not supplied"),
      provenance: {
        contentSha256: archive.dataset.content_sha256,
        publishedAt: archive.dataset.published_at ?? "Not supplied",
        sourceSampleSha256: value("source_sample_sha256", "Not supplied"),
        sourceProduct: value("source_url", "Not supplied"),
        licence: value("licence", "Not supplied"),
        processing: value("processing", "Not supplied"),
        limitations: typeof manifest === "object" && !Array.isArray(manifest) && Array.isArray(manifest.limitations)
          ? manifest.limitations.filter((item): item is string => typeof item === "string") : [],
      },
    };
  }
  return <>
    <SiteHeader dashboard />
    <main id="main-content" className="min-h-[75vh] bg-background">
      <div className="page-width py-9 sm:py-12">
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div><p className="eyebrow text-primary">UMKA · REGIONAL ARCHIVE</p><h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Ground movement, in context.</h1><p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><MapPin aria-hidden="true" className="size-4" />{pilot.region?.name ?? "Umka"}, {pilot.region?.country ?? "Serbia"}<span aria-hidden="true" className="px-1 text-muted-foreground/50">/</span>State Road 26 study area</p></div>
          <Badge variant="outline" className="w-fit rounded-full border-primary/20 bg-accent px-3 py-1.5 font-normal text-accent-foreground"><span aria-hidden="true" className="mr-1 size-1.5 rounded-full bg-primary" />Historical archive · not live monitoring</Badge>
        </div>

        <Link href="/dashboard/recent" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-5 text-sm transition-colors hover:bg-accent"><span className="flex items-center gap-3"><Satellite aria-hidden="true" className="size-5 text-primary" /><span><strong className="block">A first look at November 2026</strong><span className="text-muted-foreground">Explore our first processed radar pair · experimental</span></span></span><span className="font-medium text-primary">View research preview →</span></Link>

        <section aria-label="Archive summary" className="mb-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
          {[
            { icon: Layers3, label: "Native coverage", value: archive.status === "ready" ? `${archive.cells.length} measurement cells` : "Not available", detail: "Original footprints · approximately 1 km" },
            { icon: CalendarDays, label: "Acquisition window", value: dataset ? `${dataset.firstDate.slice(0,4)} — ${dataset.lastDate.slice(0,4)}` : "Not available", detail: dataset ? `${dataset.epochs} dates · latest ${dateLabel(dataset.lastDate)}` : "Awaiting a published archive" },
            { icon: ShieldCheck, label: "Inspection priorities", value: "Not assessed", detail: "Regional evidence cannot rank road sections" },
          ].map(({ icon: Icon, label, value, detail }) => <Card key={label} className="py-0 shadow-none"><CardContent className="p-5 sm:p-6"><div className="flex items-center justify-between gap-2 text-sm text-muted-foreground"><span>{label}</span><Icon aria-hidden="true" className="size-4" /></div><p className="mt-4 text-xl font-semibold tracking-tight">{value}</p><p className="mt-2 text-xs leading-5 text-muted-foreground">{detail}</p></CardContent></Card>)}
        </section>

        {archive.status === "ready" && dataset ? <>
          <Alert className="mb-6 border-primary/15 bg-accent/70 px-5 py-4 text-accent-foreground"><Satellite aria-hidden="true" /><AlertTitle>Explore the evidence at its original scale.</AlertTitle><AlertDescription className="text-accent-foreground/80">Select a cell to inspect its dated line-of-sight history. These provider-derived regional estimates do not measure an individual building or establish road safety.</AlertDescription></Alert>
          <ArchiveExplorer key={dataset.id} dataset={dataset} cells={archive.cells} />
        </> : <Card className="shadow-none"><CardContent><Empty className="min-h-80"><EmptyHeader><EmptyMedia variant="icon"><Database aria-hidden="true" /></EmptyMedia><EmptyTitle>{archive.status === "empty" ? "No published archive yet" : "Archive temporarily unavailable"}</EmptyTitle><EmptyDescription className="max-w-lg text-base leading-7">{archive.status === "empty" ? "There are no reviewed observations available for this workspace. An empty archive does not mean the ground is stable." : "The observation archive could not be read. Refresh to try again. No cached sample or invented measurements will be substituted."}</EmptyDescription></EmptyHeader><RefreshStatus /></Empty></CardContent></Card>}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-xs text-muted-foreground"><p className="flex items-center gap-2"><Database aria-hidden="true" className="size-3.5" />{archive.status === "ready" ? "Published archive connected" : "Archive connection pending"} · Supabase</p><RefreshStatus /></div>
      </div>
    </main>
    <SiteFooter />
  </>;
}
