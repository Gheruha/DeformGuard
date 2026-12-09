import Link from "next/link";
import { Activity, ChartNoAxesCombined, Compass, FileCheck2, MapPin, Satellite, ScanLine, ShieldCheck } from "lucide-react";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const workflow = [
  { icon: ScanLine, title: "Observe the ground", text: "Bring dated satellite radar measurements into one view, with the original units and observation quality." },
  { icon: ChartNoAxesCombined, title: "Understand the signal", text: "Inspect displacement histories and the evidence behind each flag. Make missing observations visible." },
  { icon: ShieldCheck, title: "Plan the next inspection", text: "Connect persistent movement to nearby infrastructure so an engineer can decide what to check on site." },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main-content">
        <section className="hero-section">
          <div className="page-width grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_1fr] lg:gap-20 lg:py-24">
            <div>
              <Badge variant="outline" className="mb-7 rounded-full border-primary/20 bg-accent px-3 py-1.5 text-accent-foreground">Infrastructure & transport · Umka pilot</Badge>
              <h1 className="max-w-3xl text-[clamp(2.75rem,5.6vw,4.75rem)] font-semibold leading-[1.05] tracking-[-0.065em] text-foreground">Ground movement.<br /><span className="text-primary">Clearer decisions.</span></h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">A clearer path from satellite observations to the next infrastructure inspection.</p>
              <p className="mt-4 max-w-lg text-base leading-7 text-muted-foreground">We’re building DeformGuard around one place and one practical decision: where to inspect first along State Road 26 in Umka, Serbia.</p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Button asChild size="lg" className="rounded-full px-7"><Link href="/dashboard">Explore the pilot</Link></Button>
                <Button asChild size="lg" variant="ghost" className="rounded-full px-6"><Link href="#approach">How it will work</Link></Button>
              </div>
              <div className="mt-9 flex items-center gap-2 text-sm text-muted-foreground"><Compass aria-hidden="true" size={17} />Built for the ROSPIN Satellite Data Processing Masterclass</div>
            </div>
            <div className="signal-panel" aria-labelledby="signal-heading">
              <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/10 px-7 py-5">
                <span className="text-sm font-medium tracking-wide text-teal-100">FROM OBSERVATION TO ACTION</span>
                <Activity aria-hidden="true" className="text-teal-300" size={19} />
              </div>
              <div className="signal-contours" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
              <div className="relative z-10 px-7 pb-7 pt-14 sm:px-9">
                <div className="mb-14 flex items-center gap-3 text-white">
                  <span className="flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/10"><MapPin aria-hidden="true" size={22} /></span>
                  <div><h2 id="signal-heading" className="text-3xl font-medium tracking-tight">Umka, Serbia</h2><p className="mt-1 text-sm text-teal-100/80">State Road 26 · First pilot area</p></div>
                </div>
                <div className="space-y-3">
                  {[
                    { icon: Satellite, title: "Satellite observations", description: "Dated movement & quality" },
                    { icon: FileCheck2, title: "Evidence for review", description: "A reason behind every flag" },
                    { icon: ShieldCheck, title: "Engineering judgement", description: "A decision made in the field" },
                  ].map(({ icon: Icon, title, description }) => (
                    <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-slate-950/30 px-5 py-4 backdrop-blur-sm" key={title}>
                      <Icon aria-hidden="true" size={19} className="shrink-0 text-teal-300" /><div><h3 className="text-base font-medium text-white">{title}</h3><p className="mt-0.5 text-sm text-slate-300">{description}</p></div>
                    </div>
                  ))}
                </div>
                <p className="mt-6 text-sm leading-6 text-teal-100/70">Explore real regional observations from 2016–2024. Road-level inspection rankings remain a future step.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-card" aria-label="Pilot scope">
          <div className="page-width grid gap-8 py-8 sm:grid-cols-3">
            <div><p className="eyebrow">ONE PLACE TO START</p><p className="mt-2 text-lg font-medium text-foreground">Umka, Serbia</p></div>
            <div className="sm:border-l sm:border-border sm:pl-8"><p className="eyebrow">ONE INFRASTRUCTURE FOCUS</p><p className="mt-2 text-lg font-medium text-foreground">State Road 26</p></div>
            <div className="sm:border-l sm:border-border sm:pl-8"><p className="eyebrow">ONE CLEAR PURPOSE</p><p className="mt-2 text-lg font-medium text-foreground">Support inspection planning</p></div>
          </div>
        </section>

        <section id="approach" className="page-width scroll-mt-24 py-20 sm:py-24">
          <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div><p className="eyebrow text-primary">THE APPROACH</p><h2 className="mt-3 max-w-lg text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">Every priority needs<br className="hidden sm:block" /> a visible reason.</h2></div>
            <p className="max-w-md text-base leading-7 text-muted-foreground">Explore historical observations with their original footprints, missing values and source quality. Inspection rankings remain conditional on finer evidence.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {workflow.map(({ icon: Icon, title, text }) => (
              <Card key={title} className="border-border bg-card py-0 shadow-none">
                <CardContent className="p-7">
                  <span className="mb-7 flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground"><Icon aria-hidden="true" size={23} strokeWidth={1.6} /></span>
                  <h3 className="text-xl font-semibold tracking-tight text-foreground">{title}</h3><p className="mt-3 text-base leading-7 text-muted-foreground">{text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="mt-8 grid gap-5 rounded-2xl border border-primary/10 bg-accent p-7 md:grid-cols-[1fr_2fr] md:gap-12">
            <h3 className="text-lg font-semibold text-accent-foreground">Evidence, with its limits.</h3>
            <p className="text-base leading-7 text-accent-foreground/80">Satellite radar measures movement along its line of sight. Observation gaps and signal quality matter. Missing measurements will be labelled “Insufficient data”; inspection and safety decisions remain with the engineer.</p>
          </div>
        </section>

        <section className="page-width pb-20">
          <div className="flex flex-col justify-between gap-7 rounded-2xl bg-slate-950 px-8 py-10 sm:px-12 md:flex-row md:items-center">
            <div><p className="text-sm font-medium text-teal-300">THE FIRST RELEASE</p><h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">The foundation is taking shape.</h2><p className="mt-3 max-w-xl text-base leading-7 text-slate-300">Explore the pilot workspace and see the current data availability.</p></div>
            <Button asChild size="lg" className="rounded-full bg-white px-7 text-slate-950 hover:bg-teal-50"><Link href="/dashboard">Open the workspace</Link></Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
