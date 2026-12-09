import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <><SiteHeader /><main id="main-content" className="page-width flex min-h-[65vh] flex-col items-center justify-center py-16 text-center"><p className="eyebrow text-primary">PAGE NOT FOUND</p><h1 className="mt-4 text-4xl font-semibold tracking-tight text-foreground">Let’s get you back on track.</h1><p className="mt-5 max-w-md text-base leading-7 text-muted-foreground">This page isn’t part of the pilot workspace. You can return to the project overview or explore the Umka dashboard.</p><div className="mt-8 flex flex-wrap justify-center gap-3"><Button asChild><Link href="/">Project overview</Link></Button><Button asChild variant="outline"><Link href="/dashboard">Umka dashboard</Link></Button></div></main><SiteFooter /></>;
}
