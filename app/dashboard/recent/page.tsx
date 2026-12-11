import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CalendarDays, FlaskConical, Satellite, ScanLine } from "lucide-react";
import { requireAnalyst } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import inspection from "@/data/updates/sentinel1-raster-inspection.json";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "November 2026 · Research preview", robots: { index: false, follow: false } };
export default async function Recent() {
  await requireAnalyst("/dashboard/recent");
  const coherence = inspection.bands.find(band => band.description === "coh_VV")!;
  return <><SiteHeader dashboard /><main id="main-content" className="page-width min-h-[75vh] py-10 sm:py-12">
    <Button asChild variant="ghost" size="sm" className="mb-6 -ml-3"><Link href="/dashboard"><ArrowLeft aria-hidden="true" />Historical archive</Link></Button>
    <div className="flex flex-wrap items-start justify-between gap-5"><div><p className="eyebrow text-primary">UMKA · RESEARCH IN PROGRESS</p><h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Our first recent radar result.</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">We processed two Sentinel-1C acquisitions from November 2026. This is the first step toward extending the archive with new observations.</p></div><Badge variant="outline" className="rounded-full px-3 py-1.5"><FlaskConical aria-hidden="true" />Experimental preview</Badge></div>
    <section aria-label="Processing summary" className="my-7 grid gap-4 sm:grid-cols-3">{[
      { icon: CalendarDays, label: "Acquisitions", value: "8–20 November 2026", detail: "One pair · 12 days apart" },
      { icon: Satellite, label: "Radar source", value: "Sentinel-1C", detail: "Ascending track 175 · IW2 · VV" },
      { icon: ScanLine, label: "Median coherence", value: coherence.quantiles.median.toFixed(3), detail: "Signal similarity · scale 0 to 1" },
    ].map(({ icon: Icon, label, value, detail }) => <Card key={label} className="shadow-none"><CardContent><p className="flex items-center justify-between text-sm text-muted-foreground">{label}<Icon aria-hidden="true" className="size-4" /></p><p className="mt-4 text-xl font-semibold">{value}</p><p className="mt-2 text-xs text-muted-foreground">{detail}</p></CardContent></Card>)}</section>
    <Alert className="mb-7 border-primary/20 bg-accent text-accent-foreground"><FlaskConical aria-hidden="true" /><AlertTitle>Processing succeeded. Movement is not yet validated.</AlertTitle><AlertDescription className="text-accent-foreground/80">The figure shows radar coherence: how similar the signals are between acquisitions. It does not show millimetres of movement, landslide risk or road safety. A complete 2025–2026 displacement series is still in development.</AlertDescription></Alert>
    <Card className="overflow-hidden py-0 shadow-none"><CardContent className="p-0"><figure><div className="overflow-x-auto bg-white"><Image unoptimized src="/api/experimental-preview" width={1650} height={750} alt="Radar coherence around Umka for 8–20 November 2026, with a distribution of pixel values. Median coherence is 0.343; the reference point marks approximate Umka, not a road measurement." className="h-auto w-full min-w-[700px]" /></div><figcaption className="border-t p-5 text-sm leading-6 text-muted-foreground">{coherence.pixels.toLocaleString("en-GB")} pixels inspected around Umka (20.27–20.33° E, 44.64–44.70° N). About 61.9% are at or above 0.3 coherence. This threshold is descriptive; it has not been calibrated for accepting displacement measurements. Scroll the figure horizontally on a small screen.</figcaption></figure></CardContent></Card>
    <div className="mt-7 grid gap-6 md:grid-cols-2"><Card className="shadow-none"><CardContent><h2 className="text-lg font-semibold">What happens next</h2><ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-6 text-muted-foreground"><li>Verify phase conventions, valid-pixel masks and orbit provenance.</li><li>Compare overlapping pairs to check whether their phase changes agree.</li><li>Build and validate a longer time series, including atmospheric and reference checks.</li><li>Publish a separate, reviewed recent dataset when those checks pass.</li></ol></CardContent></Card><Card className="shadow-none"><CardContent><h2 className="text-lg font-semibold">Source and processing record</h2><dl className="mt-4 space-y-3 text-sm leading-6"><div><dt className="font-medium">Source</dt><dd className="text-muted-foreground">Copernicus Sentinel-1C · burst 374002</dd></div><div><dt className="font-medium">Processing</dt><dd className="text-muted-foreground">CLOUDInSAR SNAP / SNAPHU on Copernicus openEO · completed 11 December 2026</dd></div><div><dt className="font-medium">Raster fingerprint (SHA-256)</dt><dd className="break-all font-mono text-xs text-muted-foreground">{inspection.sha256}</dd></div><div><dt className="font-medium">Publication status</dt><dd className="text-muted-foreground">Unvalidated research result. The reviewed 2016–2024 archive is unchanged.</dd></div></dl></CardContent></Card></div>
  </main><SiteFooter /></>;
}
