import Link from "next/link";
import { Layers3 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export function SiteHeader({ dashboard = false }: { dashboard?: boolean }) {
  return (
    <header className="site-header">
      <div className="page-width flex min-h-20 items-center justify-between gap-3 py-4">
        <Link href="/" aria-label="DeformGuard home" className="brand-link">
          <span className="brand-mark"><Layers3 aria-hidden="true" size={22} strokeWidth={1.7} /></span>
          <span>Deform<span className="text-primary">Guard</span></span>
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-1.5 sm:gap-5">
          <Link href="/#approach" className="nav-link hidden sm:inline-flex">Our approach</Link>
          {dashboard ? (
            <Button asChild variant="ghost" className="rounded-full px-3"><Link href="/"><span className="sm:hidden">Overview</span><span className="hidden sm:inline">Project overview</span></Link></Button>
          ) : (
            <Button asChild className="rounded-full px-3 sm:px-5"><Link href="/dashboard"><span className="sm:hidden">Dashboard</span><span className="hidden sm:inline">Open dashboard</span></Link></Button>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
