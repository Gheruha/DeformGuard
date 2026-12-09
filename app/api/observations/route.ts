import { queryObservationCatalog } from "@/lib/observation-query";
export const dynamic = "force-dynamic";
export async function GET() {
  const result = await queryObservationCatalog({url:process.env.NEXT_PUBLIC_SUPABASE_URL,publishableKey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY});
  return Response.json(result,{status:result.status === "unavailable" || result.status === "not_configured" ? 503 : 200,headers:{"Cache-Control":"no-store"}});
}
