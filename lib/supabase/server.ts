import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { validConfig } from "@/lib/pilot-query";
import { loginPath, registeredUser } from "@/lib/auth-navigation";
import type { Database } from "./database.types";

export async function serverDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  if (!validConfig(url, key)) return null;
  const store = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        try { values.forEach(({ name, value, options }) => store.set(name, value, options)); }
        catch { /* Server Components cannot write; proxy owns refresh cookies and cache headers. */ }
      },
    },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.any([...(init?.signal ? [init.signal] : []), AbortSignal.timeout(10000)]) }) },
  });
}

export const validatedSession = cache(async () => {
  try {
    const client = await serverDatabase();
    if (!client) return null;
    const { data, error } = await client.auth.getUser();
    if (error || !registeredUser(data.user)) return null;
    // getUser above verifies identity; getSession is used only to forward this session's token.
    const { data: session } = await client.auth.getSession();
    if (!session.session?.access_token) return null;
    return { user: data.user!, accessToken: session.session.access_token };
  } catch { return null; }
});

export async function requireAnalyst(next: string) {
  const session = await validatedSession();
  if (!session) redirect(loginPath(next));
  return session;
}

export function observationConfig(accessToken: string) {
  return { url: process.env.NEXT_PUBLIC_SUPABASE_URL, publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, accessToken };
}

export function unauthorized() {
  return Response.json({ status: "unauthorized", message: "Sign in to access the pilot." }, {
    status: 401, headers: { "Cache-Control": "private, no-store" },
  });
}
