"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, ChartNoAxesCombined, CircleHelp, Layers3, LoaderCircle, MapPin, RotateCcw, Satellite, Table2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { HistoryTable } from "./history-table";
import { CutoffControls, EvidenceActions } from "./evidence-controls";
import { RegionalComparison } from "./regional-comparison";
import { useHistories } from "./use-histories";
import { comparisonStart, regionalTrend, type ComparisonWindow } from "@/lib/regional-trends";
import { dateLabel, historySummary, type ArchiveCell, type ArchiveSummary } from "@/lib/archive-view";

const CellMap = dynamic(() => import("./cell-map"), { ssr: false, loading: () => <Skeleton className="h-[340px] rounded-none sm:h-[420px]" /> });
const HistoryChart = dynamic(() => import("./history-chart"), { ssr: false, loading: () => <Skeleton className="h-[300px] w-full sm:h-[340px]" /> });
class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="grid h-[340px] place-content-center p-8 text-center text-muted-foreground sm:h-[420px]"><MapPin className="mx-auto mb-4 size-8" aria-hidden="true" /><p>Map unavailable.</p><p className="mt-2 text-sm">Select any cell below to explore its history.</p></div> : this.props.children; }
}

const cellName = (index: number) => `Cell ${String(index + 1).padStart(2, "0")}`;
function qualityValue(cell: ArchiveCell, key: string, digits = 0, unit = "") {
  const value = cell.quality && typeof cell.quality === "object" && !Array.isArray(cell.quality) ? cell.quality[key] : null;
  return typeof value === "number" && Number.isFinite(value) ? `${value.toFixed(digits)}${unit}` : "Not supplied";
}

export function ArchiveExplorer({ dataset, cells }: { dataset: ArchiveSummary; cells: ArchiveCell[] }) {
  const [selectedId, setSelectedId] = useState(() => cells.find(c => c.cell_id === "r76c206")?.cell_id ?? cells[0].cell_id);
  const { histories, attempt, reload } = useHistories(dataset, cells);
  const [cutoff, setCutoff] = useState(dataset.lastDate);
  const [window, setWindow] = useState<ComparisonWindow>("365");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const start = comparisonStart(dataset.firstDate, cutoff, window);
  const noteKey = `${selectedId}:${start}:${cutoff}`;
  const historyPanel = useRef<HTMLDivElement>(null);
  const selectCell = useCallback((id: string) => setSelectedId(id), []);
  const selected = cells.find(c => c.cell_id === selectedId)!;
  const index = cells.indexOf(selected);
  const current = histories[selectedId];
  const visibleRows = current?.status === "ready" ? current.rows.filter(row => row.observed_on >= start && row.observed_on <= cutoff) : null;
  const summary = visibleRows ? historySummary(visibleRows) : null;
  const comparisons = useMemo(() => cells.map(cell => {
    const history = histories[cell.cell_id];
    return { cell, trend: history?.status === "ready" ? regionalTrend(history.rows, start, cutoff) : null };
  }), [cells, histories, start, cutoff]);

  return <TooltipProvider delayDuration={200}>
    <CutoffControls dataset={dataset} cutoff={cutoff} onApply={setCutoff} />
    <RegionalComparison rows={comparisons} histories={histories} selectedId={selectedId} start={start} cutoff={cutoff} window={window} onWindow={setWindow} onSelect={id => { selectCell(id); historyPanel.current?.focus({ preventScroll: true }); historyPanel.current?.scrollIntoView({ block: "start" }); }} onReload={reload} />
    <div className="grid items-start gap-6 lg:grid-cols-[1.65fr_1fr]">
      <Card className="min-w-0 gap-0 overflow-hidden py-0 shadow-none">
        <CardHeader className="flex flex-row items-center justify-between border-b px-5 py-5 sm:px-6"><CardTitle className="flex items-center gap-2 text-base" role="heading" aria-level={2}><Layers3 aria-hidden="true" className="size-4 text-primary" />Native measurement cells</CardTitle><Badge variant="secondary">{cells.length} cells</Badge></CardHeader>
        <CardContent className="px-0"><MapBoundary><CellMap cells={cells} selectedId={selectedId} onSelect={selectCell} /></MapBoundary></CardContent>
        <div className="space-y-4 border-t px-5 py-5 sm:px-6">
          <div className="flex items-center gap-5 text-xs text-muted-foreground"><span className="flex items-center gap-2"><i aria-hidden="true" className="size-3 rounded-sm border border-teal-700 bg-teal-500/15" />Available cell</span><span className="flex items-center gap-2"><i aria-hidden="true" className="size-3 rounded-sm border-2 border-teal-800 bg-teal-500/45" />Selected</span></div>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Select a measurement cell">{cells.map((cell, i) => <Button key={cell.cell_id} variant={cell.cell_id === selectedId ? "default" : "outline"} size="sm" aria-pressed={cell.cell_id === selectedId} onClick={() => selectCell(cell.cell_id)} className="gap-1.5 text-xs">{cell.cell_id === selectedId ? <Check aria-hidden="true" className="size-3" /> : null}{cellName(i)}</Button>)}</div>
          <p className="text-xs leading-5 text-muted-foreground">Rectangles show the original 0.01° grid, approximately 1 km. Roads and place names are geographic context, not measured assets.</p>
        </div>
      </Card>

      <Card className="min-w-0 gap-0 overflow-hidden py-0 shadow-none">
        <CardHeader className="border-b px-5 py-5 sm:px-6"><p className="eyebrow text-primary">SELECTED LOCATION</p><div className="mt-1 flex items-center justify-between"><CardTitle role="heading" aria-level={2} className="text-2xl tracking-tight">{cellName(index)}</CardTitle><span className="rounded-xl bg-accent p-2.5 text-primary"><MapPin aria-hidden="true" className="size-5" /></span></div><p className="mt-1 text-sm text-muted-foreground">{((selected.south + selected.north) / 2).toFixed(4)}°N · {((selected.west + selected.east) / 2).toFixed(4)}°E</p></CardHeader>
        <CardContent className="space-y-6 p-5 sm:p-6">
          <div><label id="cell-select-label" className="mb-2 block text-sm font-medium">Measurement cell</label><Select value={selectedId} onValueChange={selectCell}><SelectTrigger aria-labelledby="cell-select-label" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{cells.map((cell, i) => <SelectItem key={cell.cell_id} value={cell.cell_id}>{cellName(i)} · row {cell.source_row}, column {cell.source_col}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/65 p-4" aria-live="polite"><div><p className="text-xs text-muted-foreground">Available values</p><p className="mt-2 text-2xl font-semibold tabular-nums">{summary?.valid ?? "—"}<span className="ml-1 text-sm font-normal text-muted-foreground">/ {visibleRows?.length ?? "—"}</span></p></div><div className="border-l pl-4"><p className="text-xs text-muted-foreground">Missing values</p><p className="mt-2 text-2xl font-semibold tabular-nums">{summary?.missing ?? "—"}</p></div></div>
          <div className="space-y-3 text-sm"><div className="flex justify-between gap-3"><span className="text-muted-foreground">Provider mask</span><span className="flex items-center gap-1.5 font-medium"><Check aria-hidden="true" className="size-3.5 text-primary" />Eligible</span></div>
            <div className="flex justify-between gap-3"><span className="inline-flex items-center gap-1.5 text-muted-foreground">Mean coherence<Tooltip><TooltipTrigger asChild><button aria-label="About mean coherence"><CircleHelp aria-hidden="true" className="size-3.5" /></button></TooltipTrigger><TooltipContent className="max-w-64">Provider coherence, from 0 to 1. This describes signal consistency, not confidence that an asset is safe.</TooltipContent></Tooltip></span><span className="font-mono">{qualityValue(selected, "coh_avg", 3)}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Network gaps</span><span className="font-mono">{qualityValue(selected, "n_gap")}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Inversion residual RMS</span><span className="font-mono">{qualityValue(selected, "resid_rms", 2, " mm")}</span></div>
          </div>
          <div className="border-t pt-4"><p className="text-sm font-medium">Quality describes the full source archive.</p><p className="mt-2 text-xs leading-5 text-muted-foreground">Eligibility is not a safety assessment or a quality check at the selected cutoff. These provider-derived estimates retain processing noise and network assumptions.</p></div>
        </CardContent>
      </Card>
    </div>

    <Card ref={historyPanel} tabIndex={-1} aria-label="Selected cell evidence" className="mt-6 min-w-0 scroll-mt-24 gap-0 overflow-hidden py-0 shadow-none focus-visible:outline-2 focus-visible:outline-primary" aria-busy={!current}>
      <CardHeader className="border-b px-5 py-5 sm:px-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><CardTitle role="heading" aria-level={2} className="flex items-center gap-2 text-base"><ChartNoAxesCombined aria-hidden="true" className="size-4 text-primary" />Displacement history <span className="font-normal text-muted-foreground">· {cellName(index)}</span></CardTitle><p className="mt-2 text-sm text-muted-foreground">Cumulative line-of-sight displacement · millimetres</p></div><Badge variant="outline" className="font-normal">{dateLabel(start)} — {dateLabel(cutoff)}</Badge></div></CardHeader>
      <CardContent className="p-5 sm:p-6">
        {!current ? <div role="status" className="space-y-5"><p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />Loading {cellName(index)} history…</p><Skeleton className="h-[300px] w-full" /></div> : current.status === "error" ? <div role="alert" className="grid min-h-60 place-content-center text-center"><p className="font-medium">History could not be loaded.</p><p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">The selected cell remains available. Retry to read its observations; no substitute values are shown.</p><Button variant="outline" className="mx-auto mt-5" onClick={reload}><RotateCcw aria-hidden="true" />Retry history</Button></div> : <Tabs defaultValue="chart" key={`${selectedId}-${start}-${cutoff}`}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><TabsList aria-label="History view"><TabsTrigger value="chart"><ChartNoAxesCombined aria-hidden="true" className="size-4" />Chart</TabsTrigger><TabsTrigger value="table"><Table2 aria-hidden="true" className="size-4" />Table</TabsTrigger></TabsList><p className="text-xs text-muted-foreground">{summary?.valid} values · {summary?.missing} missing · {summary?.longestGapDays}-day longest acquisition gap</p></div>
          <TabsContent value="chart">{summary && summary.valid > 1 ? <HistoryChart observations={visibleRows!} /> : <div className="grid min-h-60 place-content-center text-center text-sm text-muted-foreground"><p>{summary?.valid === 1 ? "One finite estimate in this window." : "No finite estimates in this window."}</p><p className="mt-2">Open Table for the exact values, or choose a later cutoff.</p></div>}</TabsContent>
          <TabsContent value="table"><HistoryTable observations={visibleRows!} /></TabsContent>
        </Tabs>}
      </CardContent>
      <EvidenceActions key={`${selectedId}-${start}-${cutoff}-${attempt}`} dataset={dataset} cell={selected} rows={visibleRows} cutoff={cutoff} start={start} note={notes[noteKey] ?? ""} onNoteChange={note => setNotes(previous => ({ ...previous, [noteKey]: note }))} trend={comparisons[index].trend} />
      <div className="border-t bg-muted/30 px-5 py-4 text-xs leading-5 text-muted-foreground sm:px-6">Positive values mean motion toward the satellite. Dots show individual archive estimates at their actual dates; missing values are not joined or filled. The zero line is the source reference, not a safety threshold.</div>
    </Card>

    <section className="mt-6 grid gap-6 rounded-xl border bg-card p-5 sm:p-7 md:grid-cols-[1fr_1.7fr]" aria-labelledby="source-heading">
      <div><p className="eyebrow text-primary">TRACEABLE TO THE SOURCE</p><h2 id="source-heading" className="mt-3 text-xl font-semibold tracking-tight">One archive. Its original context.</h2><a href={dataset.source} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline underline-offset-4">View the CEDA source<ArrowUpRight aria-hidden="true" className="size-4" /></a></div>
      <div className="space-y-4 text-sm leading-6 text-muted-foreground"><div className="grid gap-3 sm:grid-cols-2"><p><Satellite aria-hidden="true" className="mb-1 size-4 text-primary" /><span className="block font-medium text-foreground">Ascending track 175</span>Single viewing direction · regional scale</p><p><Layers3 aria-hidden="true" className="mb-1 size-4 text-primary" /><span className="block font-medium text-foreground">Original cumulative series</span>Reference area: {dataset.reference}</p></div><p>{dataset.attribution}. Contains information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noreferrer" className="underline underline-offset-4">Open Government Licence v3.0</a>.</p><details className="border-t pt-3"><summary className="cursor-pointer font-medium text-foreground">Processing and interpretation</summary><p className="mt-3">Values from the archived cumulative series are unchanged. No extra filtering, interpolation, atmospheric correction or plate adjustment is applied here. Provider processing can bridge disconnected networks using a constant-velocity assumption. A finite value does not establish movement of a particular road section.</p><p className="mt-2 break-all text-xs">Frame {dataset.frame} · Dataset {dataset.id}</p></details></div>
    </section>
  </TooltipProvider>;
}
