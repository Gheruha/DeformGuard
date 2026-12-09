import assert from "node:assert/strict";
import test from "node:test";
import { queryPilot } from "../lib/pilot-query";

const config = { url: "https://example.supabase.co", publishableKey: "sb_publishable_test" };
const region = { id: "umka", name: "Umka", country: "Serbia", asset_focus: "State Road 26" };
const reply = (body: unknown, status = 200): typeof fetch => async () =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

test("an unconfigured site works without making a database request", async () => {
  const result = await queryPilot({}, async () => { throw new Error("must not fetch"); });
  assert.deepEqual(result, { status: "not_configured", region: null });
});

test("partial configuration and privileged keys are rejected before any request", async () => {
  let requests = 0;
  const fetcher: typeof fetch = async () => { requests++; return new Response(); };
  for (const invalid of [
    { url: config.url },
    { ...config, publishableKey: "sb_secret_do_not_use" },
    { ...config, publishableKey: "eyJhbGciOiJIUzI1NiJ9.legacy_service_role" },
    { ...config, url: "http://remote.example" },
    { ...config, url: "https://user:password@example.supabase.co" },
  ]) assert.equal((await queryPilot(invalid, fetcher)).status, "unavailable");
  assert.equal(requests, 0);
});

test("connection succeeds only after reading the Umka record with a bounded uncached request", async () => {
  const fetcher: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.pathname, "/rest/v1/monitoring_regions");
    assert.equal(url.searchParams.get("id"), "eq.umka");
    assert.equal(init?.cache, "no-store");
    assert.ok(init?.signal);
    return new Response(JSON.stringify([region]), { headers: { "Content-Type": "application/json" } });
  };
  assert.deepEqual(await queryPilot(config, fetcher), { status: "connected", region });
});

test("an empty catalog is distinct from an unavailable database", async () => {
  assert.deepEqual(await queryPilot(config, reply([])), { status: "empty", region: null });
  assert.deepEqual(await queryPilot(config, reply({ message: "permission denied" }, 403)), { status: "unavailable", region: null });
});

test("network failures and invalid catalog records never claim a connection", async () => {
  assert.equal((await queryPilot(config, async () => { throw new Error("offline"); })).status, "unavailable");
  for (const row of [{ ...region, id: "elsewhere" }, { ...region, name: "" }, { id: "umka" }]) {
    assert.equal((await queryPilot(config, reply([row]))).status, "unavailable");
  }
});
