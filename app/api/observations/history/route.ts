import { queryObservationHistory } from "@/lib/observation-query";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const params=new URL(request.url).searchParams;
  const result=await queryObservationHistory({url:process.env.NEXT_PUBLIC_SUPABASE_URL,publishableKey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY},params.get("dataset") ?? "",params.get("cell") ?? "");
  const status=result.status === "ready" ? 200 : result.status === "invalid_request" ? 400 : result.status === "empty" ? 404 : 503;
  return Response.json(result,{status,headers:{"Cache-Control":"no-store"}});
}
