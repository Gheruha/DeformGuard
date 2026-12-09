"use client";

import { ArrowDownUp, ArrowUpRight, RefreshCw, ScanLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dateLabel, type ArchiveCell } from "@/lib/archive-view";
import { formatRate, trendNotice, type ComparisonWindow, type RegionalTrend } from "@/lib/regional-trends";
import type { CellHistories } from "@/lib/archive-loader";

export type ComparisonRow = { cell: ArchiveCell; trend: RegionalTrend | null };
export function RegionalComparison({ rows, histories, selectedId, start, cutoff, window, onWindow, onSelect, onReload }: {
  rows: ComparisonRow[]; histories: CellHistories; selectedId: string; start: string; cutoff: string;
  window: ComparisonWindow; onWindow: (window: ComparisonWindow) => void; onSelect: (id: string) => void; onReload: () => void;
}) {
  const loaded = rows.filter(row => row.trend).length;
  const failed = rows.filter(row => histories[row.cell.cell_id]?.status === "error").length;
  const estimated = rows.filter(row => row.trend?.rateMmYear != null).length;
  return <Card className="my-6 gap-0 overflow-hidden py-0 shadow-none" aria-labelledby="comparison-title">
    <CardHeader className="border-b p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="eyebrow text-primary">COMPARE THE REGION</p><CardTitle id="comparison-title" role="heading" aria-level={2} className="mt-2 flex items-center gap-2 text-xl"><ScanLine aria-hidden="true" className="size-5 text-primary" />One period. Nine native cells.</CardTitle><p className="mt-2 text-sm text-muted-foreground">Compare signed trends, then open a cell to inspect the dated evidence.</p></div>
        <div className="w-full sm:w-72"><label id="comparison-window-label" className="mb-2 block text-xs text-muted-foreground">Shared comparison period</label><Select value={window} onValueChange={value => onWindow(value as ComparisonWindow)}><SelectTrigger aria-labelledby="comparison-window-label" className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="365">Trailing year · 365 days</SelectItem><SelectItem value="730">Trailing two years · 730 days</SelectItem><SelectItem value="all">Archive through cutoff</SelectItem></SelectContent></Select></div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground"><Badge variant="outline">{dateLabel(start)} — {dateLabel(cutoff)}</Badge><span aria-live="polite">{loaded}/{rows.length} histories loaded · {estimated} estimates available{failed ? ` · ${failed} failed` : ""}</span>{failed ? <Button variant="outline" size="sm" onClick={onReload}><RefreshCw aria-hidden="true" />Reload histories</Button> : null}</div>
    </CardHeader>
    <CardContent className="px-0">
      <p className="px-5 py-3 text-xs text-muted-foreground lg:hidden">Swipe the table horizontally to see coverage and provider quality.</p>
      <Table><TableHeader><TableRow><TableHead className="pl-5">Cell</TableHead><TableHead className="text-right">LOS trend<br /><span className="font-normal">mm/year</span></TableHead><TableHead className="text-right">Values<br /><span className="font-normal">finite / dates</span></TableHead><TableHead className="text-right">Span<br /><span className="font-normal">days</span></TableHead><TableHead className="text-right">Largest gap<br /><span className="font-normal">incl. edges</span></TableHead><TableHead className="text-right">Coherence<br /><span className="font-normal">full archive</span></TableHead><TableHead className="min-w-60 pr-5">Coverage / fit</TableHead></TableRow></TableHeader>
        <TableBody>{rows.map(({ cell, trend }, index) => {
          const quality = cell.quality && typeof cell.quality === "object" && !Array.isArray(cell.quality) ? cell.quality.coh_avg : null;
          return <TableRow key={cell.cell_id} data-state={cell.cell_id === selectedId ? "selected" : undefined}>
            <TableCell className="pl-5"><Button variant={cell.cell_id === selectedId ? "secondary" : "ghost"} size="sm" onClick={() => onSelect(cell.cell_id)} aria-pressed={cell.cell_id === selectedId} aria-label={`Inspect Cell ${String(index + 1).padStart(2, "0")}`} className="whitespace-nowrap">Cell {String(index + 1).padStart(2, "0")}<ArrowUpRight aria-hidden="true" className="size-3" /></Button></TableCell>
            <TableCell className="text-right font-mono tabular-nums">{trend ? (trend.rateMmYear === null ? "—" : formatRate(trend.rateMmYear)) : "—"}</TableCell>
            <TableCell className="text-right tabular-nums">{trend ? `${trend.valid} / ${trend.total}` : "—"}</TableCell><TableCell className="text-right tabular-nums">{trend?.spanDays ?? "—"}</TableCell><TableCell className="text-right tabular-nums">{trend ? `${trend.longestGapDays} d` : "—"}</TableCell><TableCell className="text-right font-mono">{typeof quality === "number" ? quality.toFixed(3) : "—"}</TableCell>
            <TableCell className="max-w-sm whitespace-normal pr-5 text-xs leading-5 text-muted-foreground">{!trend ? (histories[cell.cell_id]?.status === "error" ? "History unavailable. Reload to retry." : "Loading history…") : trend.reasons.length ? <><span className="font-medium text-foreground">Not estimated. </span>{trend.reasons.join(" ")}</> : <><span className="font-medium text-foreground">Estimate available.</span> Median absolute residual {trend.residualMadMm!.toFixed(2)} mm. {trend.missing} missing.</>}</TableCell>
          </TableRow>;
        })}</TableBody>
      </Table>
    </CardContent>
    <div className="space-y-3 border-t bg-muted/20 p-5 text-xs leading-5 text-muted-foreground sm:px-6"><p className="flex gap-2"><ArrowDownUp aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />Positive means toward the satellite; negative means away. Cell order is geographic, not a priority ranking. Each estimate uses its own finite dates within the shared window.</p><details><summary className="cursor-pointer font-medium text-foreground">How estimates are calculated</summary><p className="mt-2">Median of all pairwise slopes using actual elapsed days, multiplied by 365.25. At least 12 finite values spanning 180 days are required. No finite-value gap or unobserved window edge may exceed three times the median acquisition spacing in this window. A dash means not estimated, never stable. Residuals describe scatter around the fitted line, not measurement uncertainty.</p><p className="mt-2">{trendNotice}</p></details></div>
  </Card>;
}
