import test from "node:test";
import assert from "node:assert/strict";
import { loginPath, safeReturnPath, registeredUser } from "../lib/auth-navigation";
import { checkPublicAccess } from "../scripts/demo/access";

test("return destinations reject external URLs, encoded separators and auth loops", () => {
  for (const input of ["https://evil.test", "//evil.test", "/\\evil.test", "/%2f%2fevil.test", "/dashboard?next=https://evil.test", "/login", "/auth/callback", "/investigations/../login"]) assert.equal(safeReturnPath(input), "/dashboard");
  for (const input of ["/dashboard/recent", "/investigations", "/reports", "/investigations/33333333-3333-4333-8333-333333333333"]) assert.equal(safeReturnPath(input), input);
  assert.equal(loginPath("/dashboard/recent"), "/login?next=%2Fdashboard%2Frecent");
});
test("pilot identity requires a confirmed, non-anonymous account", () => {
  assert.equal(registeredUser(null), false);
  assert.equal(registeredUser({ email_confirmed_at: "2026-12-11" }), false);
  assert.equal(registeredUser({ is_anonymous: false }), false);
  assert.equal(registeredUser({ is_anonymous: true, email_confirmed_at: "2026-12-11" }), false);
  assert.equal(registeredUser({ is_anonymous: false, email_confirmed_at: "2026-12-11" }), true);
});
const gated: typeof fetch = async input => {
  const url = new URL(String(input)), path = url.pathname;
  if (path === "/api/health") return Response.json({ application: "deformguard", status: "ok" }, { headers: { "cache-control": "no-store" } });
  if (path.startsWith("/api/")) return Response.json({ status: "unauthorized", message: "Sign in to access the pilot." }, { status: 401, headers: { "cache-control": "private, no-store" } });
  if (["/", "/login", "/register"].includes(path)) return new Response("DeformGuard", { headers: { "content-type": "text/html" } });
  return new Response(null, { status: 307, headers: { location: loginPath(path), "cache-control": "private, no-store" } });
};
test("signed-out checks fail on exposed pilot data, unsafe redirects and cacheable errors", async () => {
  assert.equal((await checkPublicAccess("https://example.test", gated)).passed, true);
  for (const broken of [new Response("exposed", { status: 200 }), new Response(null, { status: 307, headers: { location: "https://evil.test/login" } }), Response.json({ status: "unauthorized", message: "Sign in to access the pilot." }, { status: 401 })]) {
    const fetcher: typeof fetch = (input, init) => new URL(String(input)).pathname === "/api/observations" ? Promise.resolve(broken) : gated(input, init);
    assert.equal((await checkPublicAccess("https://example.test", fetcher)).passed, false);
  }
});
