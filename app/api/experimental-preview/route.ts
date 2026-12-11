import { readFile } from "node:fs/promises";
import path from "node:path";
import { unauthorized, validatedSession } from "@/lib/supabase/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!await validatedSession()) return unauthorized();
  const bytes = await readFile(path.join(process.cwd(), "assets/research/umka-november-2026-coherence.png"));
  return new Response(bytes, { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
