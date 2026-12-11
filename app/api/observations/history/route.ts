import { validatedSession, unauthorized, observationConfig } from "@/lib/supabase/server";
import { queryObservationHistory } from "@/lib/observation-query";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const session = await validatedSession();
  if (!session) return unauthorized();
  const params=new URL(request.url).searchParams;
  const result=await queryObservationHistory(observationConfig(session.accessToken),params.get("dataset") ?? "",params.get("cell") ?? "");
  const status=result.status === "ready" ? 200 : result.status === "invalid_request" ? 400 : result.status === "empty" ? 404 : 503;
  return Response.json(result,{status,headers:{"Cache-Control":"no-store"}});
}
