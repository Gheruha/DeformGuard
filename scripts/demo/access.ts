import assert from "node:assert/strict";
import { demoOrigin, type DemoCheck } from "./check";

/** Signed-out access checks. A successful data response is a failure here. */
export async function checkPublicAccess(value: string, fetcher: typeof fetch = fetch) {
  const origin = demoOrigin(value), checks: DemoCheck[] = [];
  const publicPages = ["/", "/login", "/register"];
  const protectedPages = ["/dashboard", "/dashboard/recent", "/investigations", "/investigations/33333333-3333-4333-8333-333333333333", "/reports"];
  const protectedApis = ["/api/observations", "/api/observations/history?dataset=umka-regional-v1&cell=r76c206", "/api/readiness", "/api/experimental-preview"];
  for (const path of [...publicPages, ...protectedPages, ...protectedApis, "/api/health"]) {
    const start = performance.now();
    try {
      const response = await fetcher(new URL(path, origin), { cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(15000) });
      if (protectedPages.includes(path)) {
        assert.ok([303, 307].includes(response.status));
        const location = new URL(response.headers.get("location") ?? "", origin);
        assert.equal(location.origin, origin); assert.equal(location.pathname, "/login"); assert.equal(location.searchParams.get("next"), path);
      } else if (protectedApis.includes(path)) {
        assert.equal(response.status, 401);
        assert.deepEqual(await response.json(), { status: "unauthorized", message: "Sign in to access the pilot." });
      } else {
        assert.equal(response.status, 200);
        if (path === "/api/health") { const data = await response.json(); assert.equal(data.application, "deformguard"); assert.equal(data.status, "ok"); }
        else { assert.match(response.headers.get("content-type") ?? "", /text\/html/); assert.match(await response.text(), /DeformGuard/); }
      }
      if (!publicPages.includes(path)) assert.match(response.headers.get("cache-control") ?? "", /\bno-store\b/);
      checks.push({ name: path, status: "pass", detail: protectedPages.includes(path) ? "Login required; return destination preserved." : protectedApis.includes(path) ? "No pilot data returned without a session." : "Public route responds.", durationMs: Math.round(performance.now() - start) });
    } catch {
      checks.push({ name: path, status: "fail", detail: "Response does not meet the signed-out access contract, or the request failed.", durationMs: Math.round(performance.now() - start) });
    }
  }
  return { origin, checkedAt: new Date().toISOString(), passed: checks.every(check => check.status === "pass"), checks, limits: "Signed-out HTTP access only. Registered-user data integrity, private reports and email delivery need separate verification." };
}
