import { validatedSession, unauthorized, observationConfig } from "@/lib/supabase/server";
import { queryObservationCatalog } from "@/lib/observation-query";
export const dynamic = "force-dynamic";
export async function GET() {
  const session = await validatedSession();
  if (!session) return unauthorized();
  const result = await queryObservationCatalog(observationConfig(session.accessToken));
  return Response.json(result,{status:result.status === "unavailable" || result.status === "not_configured" ? 503 : 200,headers:{"Cache-Control":"no-store"}});
}
