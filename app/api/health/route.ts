export function GET() {
  return Response.json({ status: "ok", application: "deformguard" }, {
    headers: { "Cache-Control": "no-store" },
  });
}
