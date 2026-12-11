import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { checkDemo, demoOrigin, type DemoRelease } from "../scripts/demo/check";
const release: DemoRelease = JSON.parse(readFileSync(new URL("../data/releases/umka-regional-v1/dataset.json", import.meta.url), "utf8"));
const review = JSON.parse(readFileSync(new URL("../data/releases/umka-regional-v1/review.json", import.meta.url), "utf8"));
const dataset = { ...release.manifest, id: release.id, manifest: { units: "mm", positive_direction: "toward_satellite" }, content_sha256: review.content_sha256, status: "published" };
const json = (value: unknown) => Response.json(value, { headers: { "cache-control": "no-store" } });
const fixture: typeof fetch = async (input, options) => {
  assert.equal(options?.redirect, "manual"); assert.equal(options?.cache, "no-store"); assert.ok(options?.signal);
  const url = new URL(String(input));
  if (url.pathname === "/api/health") return json({ application: "deformguard", status: "ok" });
  if (url.pathname === "/api/readiness") return json({ application: "deformguard", catalog: "connected", measurements: "ready", dataset: release.id, scope: "regional_historical_archive" });
  if (url.pathname === "/api/observations") return json({ status: "ready", dataset, cells: release.cells.map(cell => ({ ...cell, dataset_id: release.id })) });
  if (url.pathname === "/api/observations/history") {
    const cell = release.cells.find(cell => cell.cell_id === url.searchParams.get("cell"));
    return json({ status: "ready", dataset, cell, observations: release.observations.filter(row => row.cell_id === cell?.cell_id).map(({observed_on,displacement_mm}) => ({observed_on,displacement_mm})).sort((a,b) => a.observed_on.localeCompare(b.observed_on)) });
  }
  return new Response("<title>DeformGuard · Umka regional archive</title><h1>Your investigations</h1>", { headers: { "content-type": "text/html" } });
};
test("demo check validates every reviewed observation and requires the case route", async () => {
  const good = await checkDemo("https://example.test", release, review.content_sha256, fixture);
  assert.equal(good.passed, true); assert.equal(good.checks.length, 15);
  const previousRelease: typeof fetch = async (input, options) => new URL(String(input)).pathname === "/investigations" ? new Response("Not found", {status:404}) : fixture(input,options);
  const old = await checkDemo("https://example.test", release, review.content_sha256, previousRelease);
  assert.equal(old.passed, false); assert.deepEqual(old.checks.filter(row => row.status === "fail").map(row => row.name), ["Cases page"]);
});
test("demo check rejects altered evidence, missing-value substitution and protection redirects", async () => {
  const altered: typeof fetch = async (input,options) => {
    const url = new URL(String(input));
    if(url.pathname === "/api/health") return new Response(null,{status:302,headers:{location:"https://example.test/login"}});
    const response = await fixture(input,options);
    if(url.pathname !== "/api/observations/history") return response;
    const body = await response.json();
    const missing = body.observations.find((row:{displacement_mm:number|null}) => row.displacement_mm === null);
    if(missing) missing.displacement_mm = 0;
    return json(body);
  };
  const report = await checkDemo("https://example.test",release,review.content_sha256,altered);
  assert.equal(report.passed,false);
  assert.equal(report.checks.find(row => row.name === "History r76c206")?.status,"fail");
  assert.match(report.checks.find(row => row.name === "Application health")!.detail,/Access or redirect gate/);
});
test("demo check permits JSON decimal rounding but rejects changed measurements", async () => {
  const rounded = (alter: boolean): typeof fetch => async (input, options) => {
    const response = await fixture(input, options);
    if(new URL(String(input)).pathname !== "/api/observations/history") return response;
    const data = await response.json();
    for (const row of data.observations) if(row.displacement_mm !== null) row.displacement_mm = Number(row.displacement_mm.toPrecision(15));
    if(alter) data.observations[1].displacement_mm += 0.001;
    return json(data);
  };
  assert.equal((await checkDemo("https://example.test",release,review.content_sha256,rounded(false))).passed,true);
  assert.equal((await checkDemo("https://example.test",release,review.content_sha256,rounded(true))).passed,false);
});
test("demo origins reject credentials and nonlocal cleartext; failures do not expose response bodies", async () => {
  for(const origin of ["http://example.test","https://user:password@example.test","https://example.test/?token=secret","https://example.test/dashboard"]) assert.throws(()=>demoOrigin(origin));
  assert.equal(demoOrigin("http://localhost:3011/"),"http://localhost:3011");
  const report = await checkDemo("https://example.test",release,review.content_sha256,async()=>new Response("private sign-in content",{headers:{"content-type":"text/html"}}));
  assert.equal(report.passed,false); assert.ok(!JSON.stringify(report).includes("private sign-in content"));
});
