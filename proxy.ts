import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { validConfig } from "@/lib/pilot-query";
import { loginPath, registeredUser } from "@/lib/auth-navigation";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let signedIn = false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  if (validConfig(url, key)) {
    const client = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values, headers) {
          values.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
        },
      },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(10000) }) },
    });
    try { const { data, error } = await client.auth.getUser(); signedIn = !error && registeredUser(data.user); } catch { /* Fail closed on expired sessions or provider failures. */ }
  }
  // Redirect before a loading boundary streams HTTP 200. Pages and APIs also
  // verify identity independently; this early gate is not their sole defense.
  if (!signedIn && /^\/(dashboard|investigations|reports)(\/|$)/.test(request.nextUrl.pathname)) {
    const redirect = NextResponse.redirect(new URL(loginPath(request.nextUrl.pathname), request.url));
    response.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
    response = redirect;
  }
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

export const config = { matcher: ["/dashboard/:path*", "/investigations/:path*", "/reports", "/login", "/register", "/auth/:path*", "/api/observations/:path*", "/api/readiness", "/api/experimental-preview/:path*"] };
