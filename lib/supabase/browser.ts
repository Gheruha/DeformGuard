"use client";

import { type SupabaseClient } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";
import { validConfig } from "@/lib/pilot-query";
import type { Database } from "./database.types";
import type { CaseFields, CaseInsert, Investigation } from "@/lib/investigations";

type CaseDatabase = Omit<Database, "public"> & { public: Omit<Database["public"], "Tables"> & { Tables: Omit<Database["public"]["Tables"], "investigations"> & {
  investigations: { Row: Investigation; Insert: CaseInsert; Update: Partial<CaseFields>; Relationships: [] };
} } };
let client: SupabaseClient<CaseDatabase> | null = null;
export function browserDatabase() {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  if (!validConfig(url, key)) return null;
  client = createBrowserClient<CaseDatabase>(url, key, {
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.any([...(init?.signal ? [init.signal] : []), AbortSignal.timeout(15000)]) }) },
  });
  return client;
}
