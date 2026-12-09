"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dateLabel, type ArchiveObservation } from "@/lib/archive-view";

export function HistoryTable({ observations }: { observations: ArchiveObservation[] }) {
  const [page, setPage] = useState(0);
  const size = 12, pages = Math.ceil(observations.length / size);
  return <div>
    <Table>
      <TableHeader><TableRow><TableHead>Acquisition date</TableHead><TableHead className="text-right">LOS displacement</TableHead><TableHead className="text-right">Availability</TableHead></TableRow></TableHeader>
      <TableBody>{observations.slice(page * size, (page + 1) * size).map(o => <TableRow key={o.observed_on}>
        <TableCell>{dateLabel(o.observed_on)}</TableCell>
        <TableCell className="text-right font-mono tabular-nums">{o.displacement_mm === null ? "—" : `${o.displacement_mm.toFixed(2)} mm`}</TableCell>
        <TableCell className="text-right text-muted-foreground">{o.displacement_mm === null ? "Missing" : "Available"}</TableCell>
      </TableRow>)}</TableBody>
    </Table>
    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground"><span aria-live="polite">Page {page + 1} of {pages} · {observations.length} dates</span><div className="flex gap-2">
      <Button variant="outline" size="icon" aria-label="Previous dates" disabled={page === 0} onClick={() => setPage(p => p - 1)}><ChevronLeft aria-hidden="true" /></Button>
      <Button variant="outline" size="icon" aria-label="Next dates" disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)}><ChevronRight aria-hidden="true" /></Button>
    </div></div>
  </div>;
}
