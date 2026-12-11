import assert from "node:assert/strict";

export type DemoRelease = {
  id: string;
  manifest: { first_date: string; last_date: string; epoch_count: number };
  cells: { cell_id: string; west: number; east: number; south: number; north: number; mask_passed: boolean }[];
  observations: { cell_id: string; observed_on: string; displacement_mm: number | null }[];
};
export type DemoCheck = { name: string; status: "pass" | "fail"; detail: string; durationMs: number };
// Postgres JSON can serialize the same stored float with fewer decimal digits.
// This is an export-rounding tolerance in mm, not a measurement uncertainty.
export const serializationToleranceMm = 1e-10;

export function demoOrigin(value: string) {
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(url.protocol === "http:" && local)) ||
    url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("Use an HTTPS origin or local HTTP origin, without credentials, path, query or fragment.");
  }
  return url.origin;
}

/** Read-only authenticated release checks. Caller supplies a session-aware fetcher; no writes. */
export async function checkDemo(value: string, release: DemoRelease, contentHash: string, fetcher: typeof fetch = fetch) {
  const origin = demoOrigin(value), checks: DemoCheck[] = [];
  async function check(name: string, action: () => Promise<string>) {
    const start = performance.now();
    try { checks.push({ name, status: "pass", detail: await action(), durationMs: Math.round(performance.now() - start) }); }
    catch (error) {
      // Do not print fetched bodies or authentication redirects in reports.
      const detail = error instanceof assert.AssertionError ? "Response differs from the reviewed release or required application contract."
        : error instanceof SyntaxError ? "Invalid JSON response."
        : error instanceof Error && error.name === "TimeoutError" ? "Request exceeded 15 seconds."
        : error instanceof Error ? error.message : "Request failed.";
      checks.push({ name, status: "fail", detail, durationMs: Math.round(performance.now() - start) });
    }
  }
  async function response(path: string, type: "json" | "html") {
    let result: Response;
    try { result = await fetcher(new URL(path, origin), { cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(15000) }); }
    catch { throw new Error("Network request failed or exceeded 15 seconds."); }
    if (result.status !== 200) {
      throw new Error(`HTTP ${result.status}. ${[301,302,303,307,308,401,403].includes(result.status) ? "Access or redirect gate; supply a valid session and verify deployment protection separately." : "Check the deployment and its data connection."}`);
    }
    const mime = result.headers.get("content-type") ?? "";
    if (!mime.includes(type === "json" ? "application/json" : "text/html")) throw new Error("Unexpected response type; the application may be behind a sign-in page.");
    if (type === "json") assert.match(result.headers.get("cache-control") ?? "", /\bno-store\b/);
    return result;
  }
  // These independent checks remain useful even if another endpoint fails.
  await Promise.all([
    check("Home page", async () => { const html = await (await response("/", "html")).text(); assert.match(html, /DeformGuard/); return "Public home renders."; }),
    check("Archive page", async () => { const html = await (await response("/dashboard", "html")).text(); assert.match(html, /Umka regional archive/); return "Archive route renders."; }),
    check("Cases page", async () => { const html = await (await response("/investigations", "html")).text(); assert.match(html, /My reports/); return "Case workspace shell exists; authenticated behavior requires browser acceptance."; }),
    check("Application health", async () => { const data = await (await response("/api/health", "json")).json(); assert.equal(data.application, "deformguard"); assert.equal(data.status, "ok"); return "Application responds."; }),
    check("Database readiness", async () => { const data = await (await response("/api/readiness", "json")).json(); assert.equal(data.application, "deformguard"); assert.equal(data.catalog, "connected"); assert.equal(data.measurements, "ready"); assert.equal(data.dataset, release.id); assert.equal(data.scope, "regional_historical_archive"); return "Published archive connected."; }),
    check("Reviewed catalog", async () => {
      const data = await (await response("/api/observations", "json")).json();
      assert.equal(data.status, "ready"); assert.equal(data.dataset.id, release.id);
      assert.equal(data.dataset.content_sha256, contentHash); assert.equal(data.dataset.status, "published");
      assert.equal(data.dataset.epoch_count, release.manifest.epoch_count);
      assert.equal(data.dataset.first_date, release.manifest.first_date); assert.equal(data.dataset.last_date, release.manifest.last_date);
      assert.equal(data.dataset.manifest.units, "mm"); assert.equal(data.dataset.manifest.positive_direction, "toward_satellite");
      assert.equal(data.cells.length, release.cells.length);
      for (const cell of release.cells) {
        const actual = data.cells.find((item: { cell_id: string }) => item.cell_id === cell.cell_id);
        assert.ok(actual); assert.equal(actual.dataset_id, release.id);
        for (const key of ["west", "east", "south", "north", "mask_passed"] as const) assert.equal(actual[key], cell[key]);
      }
      return `${release.cells.length} native cells; reviewed dataset hash and footprints match.`;
    }),
  ]);
  // Bound requests to avoid turning the rehearsal check into load testing.
  for (let offset = 0; offset < release.cells.length; offset += 3) {
    await Promise.all(release.cells.slice(offset, offset + 3).map(cell => check(`History ${cell.cell_id}`, async () => {
      const query = new URLSearchParams({ dataset: release.id, cell: cell.cell_id });
      const data = await (await response(`/api/observations/history?${query}`, "json")).json();
      assert.equal(data.status, "ready"); assert.equal(data.dataset.id, release.id); assert.equal(data.cell.cell_id, cell.cell_id);
      assert.equal(data.dataset.content_sha256, contentHash);
      const expected = release.observations.filter(row => row.cell_id === cell.cell_id)
        .map(({ observed_on, displacement_mm }) => ({ observed_on, displacement_mm })).sort((a,b) => a.observed_on.localeCompare(b.observed_on));
      assert.equal(data.observations.length, expected.length);
      expected.forEach((row, index) => {
        const actual = data.observations[index];
        assert.equal(actual.observed_on, row.observed_on);
        if (row.displacement_mm === null || row.displacement_mm === 0) assert.equal(actual.displacement_mm, row.displacement_mm);
        else {
          assert.equal(typeof actual.displacement_mm, "number");
          assert.ok(Math.abs(actual.displacement_mm - row.displacement_mm) <= serializationToleranceMm);
        }
      });
      return `${expected.length} dates verified; ${expected.filter(row => row.displacement_mm === null).length} missing values preserved; numeric tolerance ${serializationToleranceMm} mm.`;
    })));
  }
  return { origin, dataset: release.id, checkedAt: new Date().toISOString(), passed: checks.every(check => check.status === "pass"), checks,
    limits: "Authenticated HTTP/data checks only. Browser interaction, authentication, saved-case writes, downloads, email redirects and scientific validity are separate checks." };
}
