import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ChartNoAxesCombined, CircleHelp, Database, FileCheck2, Layers3, ListFilter, MapPin, Satellite } from "lucide-react";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { RefreshStatus } from "@/components/refresh-status";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { getPilotStatus } from "@/lib/pilot";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Umka pilot workspace",
  description: "DeformGuard's Umka pilot workspace. Review current data availability and the foundation for evidence-led inspection planning.",
};

const connectionLabels = {
  not_configured: { title: "Awaiting connection", description: "The project database has not been configured for this deployment. The Umka pilot details below come from the project brief." },
  unavailable: { title: "Connection unavailable", description: "The project catalog could not be read. Check the Supabase connection and database migration, then refresh. No measurements are being displayed." },
  empty: { title: "Pilot record missing", description: "The database is reachable, but the Umka pilot record is missing. Apply the pilot catalog migration, then refresh." },
  connected: { title: "Catalog connected", description: "The Umka pilot details were read from Supabase. This confirms the project catalog connection; measurement data has not been imported yet." },
};

export default async function Dashboard() {
  const pilot = await getPilotStatus();
  const connection = connectionLabels[pilot.status];
  const region = pilot.region ?? { id: "umka", name: "Umka", country: "Serbia", asset_focus: "State Road 26" };

  return (
    <>
      <SiteHeader dashboard />
      <main id="main-content" className="min-h-[75vh] bg-background">
        <div className="page-width py-9 sm:py-12">
          <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="eyebrow text-primary">PILOT WORKSPACE</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">A closer look at {region.name}.</h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-muted-foreground"><MapPin aria-hidden="true" size={17} />{region.name}, {region.country}<span aria-hidden="true" className="px-1 text-muted-foreground/50">/</span>{region.asset_focus}</p>
            </div>
            <Badge variant="outline" className="w-fit rounded-full border-border bg-card px-3 py-1.5 text-muted-foreground">Historical replay · In preparation</Badge>
          </div>

          <Alert aria-labelledby="data-status-heading" className="mb-7 rounded-xl border-warning-border bg-warning p-5 text-warning-foreground">
            <CircleHelp aria-hidden="true" />
            <AlertTitle role="heading" aria-level={2} id="data-status-heading" className="text-base font-semibold">Insufficient data</AlertTitle>
            <AlertDescription className="mt-1 text-base text-warning-foreground/85"><p>No validated ground-motion observations have been imported. The workspace cannot yet assess movement or rank inspection priorities. An empty list does not mean the area is stable.</p></AlertDescription>
          </Alert>

          <section aria-label="Observation summary" className="mb-7 grid gap-4 sm:grid-cols-3">
            {[
              { icon: Satellite, title: "Available observations", value: "Not available", detail: "Awaiting a validated dataset" },
              { icon: CalendarDays, title: "Last observation", value: "Not available", detail: "Dates will come from source data" },
              { icon: FileCheck2, title: "Inspection priorities", value: "Not assessed", detail: "Evidence required before ranking" },
            ].map(({ icon: Icon, title, value, detail }) => (
              <Card key={title} className="border-border py-0 shadow-none"><CardContent className="p-6"><div className="mb-4 flex items-center justify-between gap-3 text-sm text-muted-foreground"><span>{title}</span><Icon aria-hidden="true" size={18} /></div><p className="text-xl font-semibold tracking-tight text-foreground">{value}</p><p className="mt-2 text-sm leading-6 text-muted-foreground">{detail}</p></CardContent></Card>
            ))}
          </section>

          <div className="grid items-start gap-6 lg:grid-cols-[1.65fr_1fr]">
            <section aria-labelledby="map-heading">
              <Card className="gap-0 overflow-hidden border-border py-0 shadow-none">
                <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border px-6 py-5"><CardTitle role="heading" aria-level={2} id="map-heading" className="flex items-center gap-2 text-base"><Layers3 aria-hidden="true" size={18} className="text-primary" />Ground-motion map</CardTitle><span className="text-sm text-muted-foreground">Layer pending</span></CardHeader>
                <CardContent className="empty-map-panel px-0">
                  <Empty className="min-h-88 rounded-none px-6 py-14 md:px-6 md:py-14">
                    <EmptyHeader className="gap-3">
                      <EmptyMedia variant="icon" className="mb-3 size-16 rounded-2xl border border-border bg-card text-muted-foreground shadow-sm"><MapPin aria-hidden="true" className="size-7" strokeWidth={1.5} /></EmptyMedia>
                      <EmptyTitle role="heading" aria-level={3} className="font-semibold text-foreground">The map starts with real evidence.</EmptyTitle>
                      <EmptyDescription className="text-base leading-7">Validated measurement locations, the road network, and observation quality will appear here after data import.</EmptyDescription>
                    </EmptyHeader>
                    <Badge variant="outline" className="border-border bg-card text-muted-foreground">No measurement layer loaded</Badge>
                  </Empty>
                </CardContent>
                <div className="border-t border-border bg-card px-6 py-4 text-sm leading-6 text-muted-foreground">Planned display: line-of-sight velocity in mm/year, with track and observation date.</div>
              </Card>
            </section>

            <section aria-labelledby="priorities-heading">
              <Card className="gap-0 overflow-hidden border-border py-0 shadow-none">
                <CardHeader className="border-b border-border px-6 py-5"><CardTitle role="heading" aria-level={2} id="priorities-heading" className="flex items-center gap-2 text-base"><ListFilter aria-hidden="true" size={18} className="text-primary" />Inspection priorities</CardTitle></CardHeader>
                <CardContent className="px-6 py-8">
                  <p className="text-lg font-semibold tracking-tight text-foreground">No assessment yet</p>
                  <p className="mt-3 text-base leading-7 text-muted-foreground">Road sections will be ranked only when measurements support a reviewable signal.</p>
                  <Separator className="my-7" />
                  <p className="eyebrow">EVERY FUTURE FLAG WILL INCLUDE</p>
                  <ul className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground">
                    {["The road section or nearby asset", "The trigger and supporting observations", "Observation date and measurement quality"].map((item) => <li className="flex gap-3" key={item}><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/50" />{item}</li>)}
                  </ul>
                </CardContent>
              </Card>
            </section>
          </div>

          <section aria-labelledby="history-heading" className="mt-6">
            <Card className="gap-0 border-border py-0 shadow-none">
              <CardHeader className="border-b border-border px-6 py-5"><CardTitle role="heading" aria-level={2} id="history-heading" className="flex items-center gap-2 text-base"><ChartNoAxesCombined aria-hidden="true" size={18} className="text-primary" />Displacement history</CardTitle></CardHeader>
              <CardContent className="px-0">
                <Empty className="items-start justify-start gap-5 px-6 py-8 text-left sm:flex-row sm:items-center sm:gap-8 md:px-6 md:py-8">
                  <EmptyMedia variant="icon" className="mb-0 size-14 rounded-xl text-muted-foreground"><ChartNoAxesCombined aria-hidden="true" className="size-6.5" strokeWidth={1.5} /></EmptyMedia>
                  <EmptyHeader className="max-w-3xl items-start gap-2 text-left">
                    <EmptyTitle role="heading" aria-level={3} className="text-base font-semibold text-foreground">No time series to display</EmptyTitle>
                    <EmptyDescription className="text-base leading-7">After import, selecting a measurement will show its dated line-of-sight displacement in millimetres. Gaps, track direction, and quality information will stay visible alongside the chart.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </CardContent>
            </Card>
          </section>

          <section aria-labelledby="connection-heading" className="mt-10 rounded-xl border border-border bg-card p-6 sm:p-7">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-start gap-4"><Database aria-hidden="true" size={21} className="mt-1 shrink-0 text-muted-foreground" /><div aria-live="polite" aria-atomic="true"><p className="eyebrow">PROJECT SETUP</p><h2 id="connection-heading" className="mt-2 text-lg font-semibold text-foreground">Supabase · {connection.title}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{connection.description}</p></div></div>
              <div className="shrink-0"><RefreshStatus /></div>
            </div>
          </section>

          <p className="mt-7 text-sm leading-6 text-muted-foreground">This pilot supports evidence review and inspection planning. An engineer makes field and safety decisions. <Link href="/#approach" className="font-medium text-primary underline decoration-primary/30 underline-offset-4">Read about the approach</Link>.</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
