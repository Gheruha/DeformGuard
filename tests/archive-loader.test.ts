import assert from "node:assert/strict";
import test from "node:test";
import { loadCellHistories, type CellHistories } from "../lib/archive-loader";
import type { ArchiveSummary } from "../lib/archive-view";
const dataset: ArchiveSummary = { id: "sample", firstDate: "2020-01-01", lastDate: "2020-01-01", epochs: 1, source: "", reference: "", attribution: "", frame: "" };
const response = (cell: string) => Response.json({ status: "ready", dataset: { id: dataset.id }, cell: { cell_id: cell }, observations: [{ observed_on: dataset.firstDate, displacement_mm: 0 }] });

test("history loading bounds concurrency and isolates failed or mismatched cells", async () => {
  let active = 0, peak = 0;
  const histories: CellHistories = {};
  const fetcher: typeof fetch = async (input, options) => {
    const cell = new URL(String(input), "https://example.test").searchParams.get("cell")!;
    assert.equal(options?.cache, "no-store");
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setTimeout(resolve, 5));
    active--;
    return cell === "bad" ? new Response(null, { status: 503 }) : response(cell === "wrong" ? "another" : cell);
  };
  await loadCellHistories(dataset, ["one", "bad", "two", "wrong", "three", "four"], (id, result) => histories[id] = result, new AbortController().signal, fetcher);
  assert.equal(peak, 3);
  assert.equal(Object.keys(histories).length, 6);
  for (const id of ["one", "two", "three", "four"]) assert.equal(histories[id]?.status, "ready");
  for (const id of ["bad", "wrong"]) assert.equal(histories[id]?.status, "error");
});

test("cancellation suppresses late results and prevents queued requests", async () => {
  const controller = new AbortController();
  let calls = 0, published = 0;
  const fetcher: typeof fetch = async () => { calls++; controller.abort(); return response("one"); };
  await loadCellHistories(dataset, ["one", "two", "three", "four"], () => published++, controller.signal, fetcher);
  assert.equal(published, 0);
  assert.equal(calls, 1);
});
