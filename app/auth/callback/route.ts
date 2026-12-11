import { NextResponse } from "next/server";
import { serverDatabase } from "@/lib/supabase/server";
import { safeReturnPath } from "@/lib/auth-navigation";

export async function GET(request: Request) {
  const url = new URL(request.url), code = url.searchParams.get("code");
  const next = url.searchParams.get("recovery") === "1" ? "/auth/reset-password" : safeReturnPath(url.searchParams.get("next"));
  if (code) {
    try {
      const client = await serverDatabase();
      if (client) {
        const { error } = await client.auth.exchangeCodeForSession(code);
        if (!error) return NextResponse.redirect(new URL(next, url.origin), { headers: { "Cache-Control": "private, no-store" } });
      }
    } catch { /* Expired or invalid links return to sign-in without exposing provider details. */ }
  }
  return NextResponse.redirect(new URL(`/login?error=confirmation&next=${encodeURIComponent(safeReturnPath(url.searchParams.get("next")))}`, url.origin), { headers: { "Cache-Control": "private, no-store" } });
}
