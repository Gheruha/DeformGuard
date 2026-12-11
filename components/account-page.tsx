import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AuthPanel } from "@/components/investigations/auth-panel";
import { Card, CardContent } from "@/components/ui/card";
import { Satellite, FileText, ShieldCheck } from "lucide-react";

export function AccountPage({ mode, next, error }: { mode: "signin" | "signup"; next: string; error?: string }) {
  return <><SiteHeader /><main id="main-content" className="page-width grid min-h-[75vh] items-center gap-10 py-12 lg:grid-cols-2 lg:gap-20">
    <div><p className="eyebrow text-primary">YOUR UMKA WORKSPACE</p><h1 className="mt-4 max-w-lg text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">A closer look at ground movement.</h1><p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground">Create an account to explore the pilot, investigate the evidence and keep your reports in one place.</p>
      <ul className="mt-8 space-y-5">{[{ icon: Satellite, title: "Explore the evidence", detail: "Historical measurements and an experimental 2026 radar preview." }, { icon: FileText, title: "Return to your reports", detail: "Save the source, your question and the next step." }, { icon: ShieldCheck, title: "A private workspace", detail: "Your saved investigations belong to your account." }].map(({ icon: Icon, title, detail }) => <li key={title} className="flex gap-3"><Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" /><div><p className="text-sm font-medium">{title}</p><p className="mt-1 text-sm leading-6 text-muted-foreground">{detail}</p></div></li>)}</ul>
    </div>
    <Card className="w-full max-w-xl justify-self-center py-8 shadow-none"><CardContent className="px-6 sm:px-8"><AuthPanel key={mode} initialMode={mode} next={next} initialError={error} /></CardContent></Card>
  </main><SiteFooter /></>;
}
