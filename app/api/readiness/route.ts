import { getPilotStatus } from "@/lib/pilot";

export const dynamic = "force-dynamic";

export async function GET() {
  const pilot = await getPilotStatus();
  return Response.json({
    application: "deformguard",
    catalog: pilot.status,
    // This milestone has no measurement store or ingestion pipeline yet.
    measurements: "not_configured",
  }, {
    status: pilot.status === "connected" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
