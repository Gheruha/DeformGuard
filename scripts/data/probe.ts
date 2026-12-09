import { mkdir, readFile, writeFile } from "node:fs/promises";
import { download } from "./download";

async function main() {
  const frame = "175A_04592_131313";
  const path = `/neodc/comet/publications_data/AHB_LiCSBAS/v1.0/AHB_LiCSBAS_outputs.202512_unzipped/${frame}`;
  const raw = "data/raw/umka-candidate";
  const output = "data/feasibility";
  const args = process.argv.slice(2);
  if (args.length) throw new Error("Usage: npm run data:probe (metadata only)");
  await mkdir(output, { recursive: true });
  const report: Record<string, unknown> = {
    checked_at: new Date().toISOString(), frame,
    search_bbox: [20.25, 44.60, 20.45, 44.75],
    bbox_note: "Broad search area, not the landslide boundary",
    catalogue: "https://catalogue.ceda.ac.uk/uuid/5c8a8297aed24118b23440f6742b860e/",
    accepted_for_publication: false,
    scope: "Source feasibility only; a reachable file does not establish valid Umka observations",
  };
  const errors: string[] = [];

  async function smallJson(url: string, name: string) {
    const destination = `${raw}/${name}.json`;
    const receipt = await download(url, destination, 2_000_000);
    return { receipt, value: JSON.parse(await readFile(destination, "utf8")) };
  }

  try {
    const { receipt, value } = await smallJson(`https://data.ceda.ac.uk${path}?json`, "ceda-listing");
    if (!Array.isArray(value.items)) throw new Error("Invalid CEDA directory response");
    report.ceda_listing = receipt;
    report.files = value.items.map((item: { name: string; size: number }) => ({ name: item.name, bytes: item.size }));
    const cube = value.items.find((item: { name: string }) => item.name === `${frame}.cum.h5`);
    if (!cube || !Number.isSafeInteger(cube.size) || cube.size <= 0) throw new Error("No sized displacement cube listed");
    report.grid = await download(`https://dap.ceda.ac.uk${path}/${frame}.EQA.dem_par`, `${raw}/grid.dem_par`, 10_000);
    report.cube = { status: "not_downloaded", bytes: cube.size,
      command: ".venv/bin/python scripts/data/inspect_sample.py",
      method: "Bounded HTTP ranges; no whole-file download required" };
  } catch (error) { errors.push(`CEDA: ${error instanceof Error ? error.message : "request failed"}`); }

  try {
    const { receipt, value } = await smallJson("https://geodes-portal.cnes.fr/api/stac/search?collections=FLATSIM_TIMESERIE&bbox=20.25,44.60,20.45,44.75&limit=5", "flatsim-listing");
    if (!Array.isArray(value.features)) throw new Error("Invalid STAC collection");
    report.flatsim = { receipt, search_limit: 5, exhaustive: false,
      candidates: value.features.map((item: { id: string; bbox: unknown; properties: Record<string, unknown> }) => ({
        id: item.id, bbox: item.bbox, visibility: item.properties.visibility,
        resolution_value: item.properties["raster:spatial_resolution"], resolution_units: "unverified",
        start: item.properties.start_datetime, end: item.properties.end_datetime,
        access: "Metadata only; private products not downloaded",
      })), licence_review: "CNES product CC BY-NC 4.0 conflicts with generic STAC Apache link; resolve before reuse" };
  } catch (error) { errors.push(`FLATSIM: ${error instanceof Error ? error.message : "request failed"}`); }
  report.errors = errors;
  await writeFile(`${output}/source-probe.json`, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Source report: ${output}/source-probe.json`);
  console.log(errors.length ? errors.join("\n") : "Source checks complete. Run the local sample inspector before accepting any observations.");
  if (errors.length) process.exitCode = 1;
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
