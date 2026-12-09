import { readHistoryResponse, type ArchiveObservation, type ArchiveSummary } from "./archive-view";

export type CellHistory = { status: "ready"; rows: ArchiveObservation[] } | { status: "error" };
export type CellHistories = Record<string, CellHistory | undefined>;

/** At most three uncached requests; failures remain local to the affected cell. */
export async function loadCellHistories(dataset: ArchiveSummary, ids: string[], publish: (id: string, result: CellHistory) => void, signal: AbortSignal, fetcher: typeof fetch = fetch) {
  let next = 0;
  async function worker() {
    while (next < ids.length && !signal.aborted) {
      const id = ids[next++];
      let result: CellHistory;
      try {
        const params = new URLSearchParams({ dataset: dataset.id, cell: id });
        const response = await fetcher(`/api/observations/history?${params}`, {
          cache: "no-store", signal: AbortSignal.any([signal, AbortSignal.timeout(16000)]),
        });
        if (!response.ok) throw new Error("History unavailable");
        result = { status: "ready", rows: readHistoryResponse(await response.json(), dataset, id) };
      } catch { result = { status: "error" }; }
      if (!signal.aborted) publish(id, result);
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, ids.length) }, worker));
}
