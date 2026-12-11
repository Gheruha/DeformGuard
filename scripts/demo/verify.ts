import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { checkPublicAccess } from "./access";
import { checkDemo, demoOrigin } from "./check";

async function main() {
const args = process.argv.slice(2);
if (args.includes("--help")) {
  console.log("Usage: npm run demo:check -- --url https://deformguard.vercel.app [--json] [--authenticated]\nDefaults to signed-out access checks. --authenticated checks the reviewed release using DEFORMGUARD_TEST_COOKIE from the environment; the cookie is never printed.");
} else {
  try {
    if (args[0] !== "--url" || !args[1] || args.length > 4 || args.slice(2).some(arg => !["--json", "--authenticated"].includes(arg))) throw new Error("Use --url <origin> [--json] [--authenticated], or --help.");
    const raw = await readFile(new URL("../../data/releases/umka-regional-v1/dataset.json", import.meta.url));
    const review = JSON.parse(await readFile(new URL("../../data/releases/umka-regional-v1/review.json", import.meta.url), "utf8"));
    if (createHash("sha256").update(raw).digest("hex") !== review.release_file_sha256 || review.status !== "approved_regional_archive" || review.blockers.length) throw new Error("Local release does not match its approval. Stop and review the data before checking a deployment.");
    const origin = demoOrigin(args[1]);
    const authenticated = args.includes("--authenticated"), cookie = process.env.DEFORMGUARD_TEST_COOKIE;
    if (authenticated && !cookie) throw new Error("Authenticated verification requires DEFORMGUARD_TEST_COOKIE in the environment. Never paste a session into chat or commit it.");
    const sessionFetch: typeof fetch = (input, init) => fetch(input, { ...init, headers: { ...Object.fromEntries(new Headers(init?.headers)), Cookie: cookie! } });
    const report = authenticated ? await checkDemo(origin, JSON.parse(raw.toString()), review.content_sha256, sessionFetch) : await checkPublicAccess(origin);
    if (args.includes("--json")) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(`DeformGuard demo check: ${report.origin}`);
      for (const check of report.checks) console.log(`${check.status.toUpperCase()} ${check.name}: ${check.detail} (${check.durationMs} ms)`);
      console.log(`\n${report.passed ? "Requested application checks passed." : "Release checks failed; inspect the failures before presenting."}\n${report.limits}`);
    }
    if (!report.passed) process.exitCode = 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Demo check failed.");
    process.exitCode = 1;
  }
}
}
void main();
