import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";

export async function readRelease(directory: string) {
  const bytes = await readFile(resolve(directory, "dataset.json"));
  const payload = JSON.parse(bytes.toString("utf8"));
  const review = JSON.parse(await readFile(resolve(directory, "review.json"), "utf8"));
  if (createHash("sha256").update(bytes).digest("hex") !== review.release_file_sha256 ||
      payload.id !== review.dataset_id || review.status !== "approved_regional_archive" ||
      !Array.isArray(review.blockers) || review.blockers.length ||
      payload.manifest?.source_sample_sha256 !== review.source_sample_sha256 ||
      payload.manifest?.mask_sha256 !== review.mask_sha256) {
    throw new Error("Release content does not match its source review");
  }
  return { payload, review };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== "--publish")) throw new Error("Usage: npm run data:import -- [--publish]");
  const { payload, review } = await readRelease("data/releases/umka-regional-v1");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key?.startsWith("sb_secret_")) throw new Error("Set the Supabase URL and a server-only SUPABASE_SECRET_KEY in your local environment");
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== "/") throw new Error("Invalid Supabase URL");
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const staged = await client.rpc("stage_observation_dataset", { payload }).abortSignal(AbortSignal.timeout(30_000));
  if (staged.error) throw new Error(`Import failed (${staged.error.code}); the previous public release is unchanged`);
  console.log(`Staged ${payload.id}. Identical retries do not duplicate records.`);
  if (args.includes("--publish")) {
    const published = await client.rpc("publish_observation_dataset", { dataset_key: payload.id, source_review: review }).abortSignal(AbortSignal.timeout(30_000));
    if (published.error) throw new Error(`Publication rejected (${published.error.code}); the previous public release is unchanged`);
    console.log(`Published ${payload.id} for regional historical display.`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
