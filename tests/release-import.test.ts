import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, copyFile, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readRelease } from "../scripts/data/import";

test("reviewed release is readable and changed payloads cannot reuse its approval", async () => {
  const source = "data/releases/umka-regional-v1";
  const result = await readRelease(source);
  assert.equal(result.payload.observations.length, 3204);
  const directory = await mkdtemp(join(tmpdir(), "deformguard-release-"));
  try {
    await copyFile(join(source,"dataset.json"),join(directory,"dataset.json"));
    await copyFile(join(source,"review.json"),join(directory,"review.json"));
    const payload = JSON.parse(await readFile(join(directory,"dataset.json"),"utf8"));
    payload.observations[0].displacement_mm = 999;
    await writeFile(join(directory,"dataset.json"),JSON.stringify(payload));
    await assert.rejects(readRelease(directory),/does not match/);
    await copyFile(join(source,"dataset.json"),join(directory,"dataset.json"));
    const review = JSON.parse(await readFile(join(directory,"review.json"),"utf8"));
    review.blockers = ["Unresolved correction convention"];
    await writeFile(join(directory,"review.json"),JSON.stringify(review));
    await assert.rejects(readRelease(directory),/does not match/);
  } finally { await rm(directory,{recursive:true}); }
});
