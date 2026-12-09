import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="page-width flex flex-col gap-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div><span className="font-semibold text-foreground">DeformGuard</span><span className="mx-3 text-border">/</span>ROSPIN Masterclass project</div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <span>Umka, Serbia · Pilot in development</span>
          <Link href="/#approach" className="underline decoration-border underline-offset-4 hover:text-primary">Methodology</Link>
        </div>
      </div>
    </footer>
  );
}
