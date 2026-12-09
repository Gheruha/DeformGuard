"use client";

import { useState } from "react";
import { CalendarRange, Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { dateLabel, type ArchiveCell, type ArchiveObservation, type ArchiveSummary } from "@/lib/archive-view";
import { evidenceBriefing, evidenceCsv, evidenceSnapshot, maxNoteLength, retrospectiveNotice, validCutoff } from "@/lib/evidence-export";
import { formatRate, type RegionalTrend } from "@/lib/regional-trends";

export function CutoffControls({ dataset, cutoff, onApply }: {
  dataset: ArchiveSummary; cutoff: string; onApply: (value: string) => void;
}) {
  const [error, setError] = useState(false);
  return <section aria-label="Historical date filter" className="mb-6 rounded-xl border bg-card p-5 sm:p-6">
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div><p className="flex items-center gap-2 text-sm font-medium"><CalendarRange aria-hidden="true" className="size-4 text-primary" />Explore a historical window</p><p className="mt-2 text-sm text-muted-foreground" aria-live="polite">Applied cutoff: <span className="font-medium text-foreground">{dateLabel(cutoff)}</span> · inclusive</p></div>
      <form noValidate onSubmit={event => {
        event.preventDefault();
        const draft = String(new FormData(event.currentTarget).get("cutoff") ?? "");
        if (!validCutoff(draft, dataset)) { setError(true); return; }
        setError(false); onApply(draft);
      }} className="flex flex-wrap items-end gap-2">
        <div><label htmlFor="archive-cutoff" className="mb-2 block text-xs text-muted-foreground">Acquisitions through</label><Input id="archive-cutoff" type="date" min={dataset.firstDate} max={dataset.lastDate} name="cutoff" defaultValue={cutoff} required onChange={() => setError(false)} aria-invalid={error} aria-describedby={error ? "cutoff-error" : "cutoff-help"} className="w-44" /></div>
        <Button type="submit" size="sm">Apply date</Button>
        <Button type="button" size="sm" variant="outline" onClick={event => { const input = event.currentTarget.form?.elements.namedItem("cutoff"); if (input instanceof HTMLInputElement) input.value = dataset.lastDate; setError(false); onApply(dataset.lastDate); }}>Latest date</Button>
      </form>
    </div>
    {error ? <p id="cutoff-error" role="alert" className="mt-3 text-sm text-destructive">Choose a date between {dateLabel(dataset.firstDate)} and {dateLabel(dataset.lastDate)}. The applied cutoff has not changed.</p> : null}
    <p id="cutoff-help" className="mt-4 max-w-4xl text-xs leading-5 text-muted-foreground">{retrospectiveNotice}</p>
  </section>;
}

function download(content: string, mime: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url; link.download = filename;
  document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function EvidenceActions({ dataset, cell, rows, cutoff, start, note, onNoteChange, trend }: {
  dataset: ArchiveSummary; cell: ArchiveCell; rows: ArchiveObservation[] | null; cutoff: string; start: string;
  note: string; onNoteChange: (note: string) => void; trend: RegionalTrend | null;
}) {
  const [message, setMessage] = useState("");
  const enabled = !!rows?.length && !!dataset.provenance;
  function exportFile(format: "csv" | "html") {
    if (!rows) return;
    try {
      const snapshot = evidenceSnapshot(dataset, cell, rows, cutoff, new Date().toISOString(), { start, note });
      const filename = `deformguard-${dataset.id}-${cell.cell_id}-from-${start}-through-${cutoff}.${format}`;
      download(format === "csv" ? evidenceCsv(snapshot) : evidenceBriefing(snapshot), format === "csv" ? "text/csv;charset=utf-8" : "text/html;charset=utf-8", filename);
      setMessage(`${format === "csv" ? "CSV" : "Briefing"} download requested for ${cell.cell_id}, through ${dateLabel(cutoff)}.`);
    } catch { setMessage("Export could not be prepared. Reload the selected history and try again."); }
  }
  return <div className="border-t px-5 py-5 sm:px-6">
    {trend ? <div className="mb-6 rounded-xl border bg-muted/30 p-4 text-sm"><p className="font-medium">Selected cell · exploratory LOS trend</p><p className="mt-2 text-2xl font-semibold tabular-nums">{formatRate(trend.rateMmYear)}{trend.rateMmYear !== null ? <span className="ml-2 text-sm font-normal text-muted-foreground">mm/year</span> : null}</p><p className="mt-2 text-xs leading-5 text-muted-foreground">{trend.reasons.length ? trend.reasons.join(" ") : `Median absolute residual: ${trend.residualMadMm!.toFixed(2)} mm. This describes scatter, not uncertainty.`}<br />Finite coverage: {trend.firstFinite ? `${dateLabel(trend.firstFinite)} — ${dateLabel(trend.lastFinite!)}` : "none"}. No safety conclusion is established.</p></div> : null}
    <div className="mb-6"><label htmlFor="analyst-note" className="block text-sm font-medium">Analyst note</label><p id="analyst-note-help" className="mb-3 mt-1 text-xs leading-5 text-muted-foreground">Your interpretation for this cell and period, included in both downloads and marked as unvalidated. Notes stay on this page while switching selections; download to save them before reloading.</p><Textarea id="analyst-note" value={note} onChange={event => onNoteChange(event.target.value)} maxLength={maxNoteLength} rows={3} aria-describedby="analyst-note-help analyst-note-count" placeholder="What deserves a closer look? Record the evidence, its limitations and a follow-up question." /><p id="analyst-note-count" className="mt-2 text-right text-xs text-muted-foreground">{note.length} / {maxNoteLength}</p></div>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-sm font-medium">Take the evidence with you</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Selected cell and period · trend method, note, source and limitations included.<br />The briefing is a printable HTML file; open it to print or save as PDF.</p></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={!enabled} onClick={() => exportFile("csv")}><Download aria-hidden="true" />Download CSV</Button><Button size="sm" disabled={!enabled} onClick={() => exportFile("html")}><FileText aria-hidden="true" />Download briefing</Button></div>
    </div>
    <p role="status" className="mt-2 text-xs text-muted-foreground">{message || (!enabled ? "Exports become available when the selected history has loaded." : "")}</p>
  </div>;
}
