"use client";

import { useEffect, useState } from "react";
import { loadCellHistories, type CellHistories } from "@/lib/archive-loader";
import type { ArchiveCell, ArchiveSummary } from "@/lib/archive-view";

export function useHistories(dataset: ArchiveSummary, cells: ArchiveCell[]) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ attempt: number; datasetId: string; entries: CellHistories } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const ids = cells.map(cell => cell.cell_id);
    const preferred = ids.indexOf("r76c206");
    if (preferred > 0) ids.unshift(...ids.splice(preferred, 1));
    void loadCellHistories(dataset, ids, (id, result) => {
      setState(previous => ({ attempt, datasetId: dataset.id, entries: {
        ...(previous?.attempt === attempt && previous.datasetId === dataset.id ? previous.entries : {}), [id]: result,
      } }));
    }, controller.signal);
    return () => controller.abort();
  }, [dataset, cells, attempt]);
  return { histories: state?.attempt === attempt && state.datasetId === dataset.id ? state.entries : {},
    attempt, reload: () => setAttempt(value => value + 1) };
}
