import { validatedSession, unauthorized, observationConfig } from "@/lib/supabase/server";
import { getPilotStatus } from "@/lib/pilot";
import { queryObservationCatalog } from "@/lib/observation-query";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await validatedSession();
  if (!session) return unauthorized();
  const [pilot, observations] = await Promise.all([
    getPilotStatus(),
    queryObservationCatalog(observationConfig(session.accessToken)),
  ]);
  return Response.json({
    application: "deformguard",
    catalog: pilot.status,
    measurements: observations.status,
    dataset: observations.status === "ready" ? observations.dataset.id : null,
    scope: "regional_historical_archive",
  }, {
    status: pilot.status === "connected" && observations.status === "ready" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
