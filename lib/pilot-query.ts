import { createClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";

export type PilotRegion = Pick<Database["public"]["Tables"]["monitoring_regions"]["Row"], "id" | "name" | "country" | "asset_focus">;
export type PilotStatus = {
  status: "not_configured" | "unavailable" | "empty" | "connected";
  region: PilotRegion | null;
};

export type SupabaseConfig = { url?: string; publishableKey?: string; accessToken?: string };

export function validConfig(url: string, key: string): boolean {
  try {
    const parsed = new URL(url);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    return (
      (parsed.protocol === "https:" || (local && parsed.protocol === "http:")) &&
      !parsed.username && !parsed.password && !parsed.search && !parsed.hash &&
      parsed.pathname === "/" && key.startsWith("sb_publishable_")
    );
  } catch {
    return false;
  }
}

function isPilotRegion(value: unknown): value is PilotRegion {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return row.id === "umka" && ["name", "country", "asset_focus"].every(
    (key) => typeof row[key] === "string" && row[key].trim().length > 0,
  );
}

/** Reads public project configuration only. Success does not imply monitoring data exists. */
export async function queryPilot(config: SupabaseConfig, fetcher: typeof fetch = fetch): Promise<PilotStatus> {
  const url = config.url?.trim();
  const key = config.publishableKey?.trim();
  if (!url && !key) return { status: "not_configured", region: null };
  if (!url || !key || !validConfig(url, key)) return { status: "unavailable", region: null };

  try {
    const supabase = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (input, init) => fetcher(input, { ...init, cache: "no-store" }) },
    });
    const { data, error } = await supabase
      .from("monitoring_regions")
      .select("id,name,country,asset_focus")
      .eq("id", "umka")
      .abortSignal(AbortSignal.timeout(6_000))
      .maybeSingle();

    if (error) return { status: "unavailable", region: null };
    if (!data) return { status: "empty", region: null };
    if (!isPilotRegion(data)) return { status: "unavailable", region: null };
    return { status: "connected", region: data };
  } catch {
    // Keep connection diagnostics out of the public response (URLs, keys, SQL errors).
    return { status: "unavailable", region: null };
  }
}
