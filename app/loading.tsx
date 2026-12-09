import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <>
      <SiteHeader dashboard />
      <main id="main-content" className="min-h-[75vh] bg-background">
        <div className="page-width py-9 sm:py-12">
          <p role="status" className="sr-only">Loading the pilot workspace…</p>
          <div aria-hidden="true">
            <div className="mb-8 space-y-4">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-10 w-full max-w-sm" />
              <Skeleton className="h-5 w-56" />
            </div>
            <Skeleton className="mb-7 h-28 w-full rounded-xl" />
            <div className="mb-7 grid gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <Card key={item} className="py-0 shadow-none">
                  <CardContent className="space-y-4 p-6"><Skeleton className="h-4 w-36 max-w-full" /><Skeleton className="h-6 w-40 max-w-full" /><Skeleton className="h-4 w-full max-w-48" /></CardContent>
                </Card>
              ))}
            </div>
            <div className="grid items-start gap-6 lg:grid-cols-[1.65fr_1fr]">
              <Skeleton className="h-112 rounded-xl" />
              <Skeleton className="h-88 rounded-xl" />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
