import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { checkDemo } from "./check";

async function main() {
const args = process.argv.slice(2);
if (args.includes("--help")) {
  console.log("Usage: npm run demo:check -- --url https://deformguard.vercel.app [--json]\nRead-only checks of public routes and every observation in the reviewed release. No account or secret required.");
} else {
  try {
    if (args[0] !== "--url" || !args[1] || args.length > 3 || (args[2] && args[2] !== "--json")) throw new Error("Use --url <origin> [--json], or --help.");
    const raw = await readFile(new URL("../../data/releases/umka-regional-v1/dataset.json", import.meta.url));
    const review = JSON.parse(await readFile(new URL("../../data/releases/umka-regional-v1/review.json", import.meta.url), "utf8"));
    if (createHash("sha256").update(raw).digest("hex") !== review.release_file_sha256 || review.status !== "approved_regional_archive" || review.blockers.length) throw new Error("Local release does not match its approval. Stop and review the data before checking a deployment.");
    const report = await checkDemo(args[1], JSON.parse(raw.toString()), review.content_sha256);
    if (args.includes("--json")) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(`DeformGuard demo check: ${report.origin}`);
      for (const check of report.checks) console.log(`${check.status.toUpperCase()} ${check.name}: ${check.detail} (${check.durationMs} ms)`);
      console.log(`\n${report.passed ? "Public application checks passed." : "Release checks failed; inspect the failures before presenting."}\n${report.limits}`);
    }
    if (!report.passed) process.exitCode = 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Demo check failed.");
    process.exitCode = 1;
  }
}
}
void main();
