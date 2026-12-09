import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { download } from "../scripts/data/download";

test("bounded downloads preserve the last good file on HTTP, size and streaming failures", async () => {
  const dir = await mkdtemp(join(tmpdir(), "deformguard-download-"));
  const path = join(dir, "sample");
  try {
    await writeFile(path, "last good");
    const cases: Array<[typeof fetch, number | undefined]> = [
      [async () => new Response("denied", { status: 403 }), undefined],
      [async () => new Response("large", { headers: { "content-length": "100" } }), undefined],
      [async () => new Response("oversized without a header"), undefined],
      [async () => new Response("short"), 7],
      [async () => new Response(new ReadableStream({ start(c) { c.error(new Error("broken stream")); } })), undefined],
    ];
    for (const [fetcher, expected] of cases) {
      await assert.rejects(download("https://example.test/data", path, 8, fetcher, expected));
      assert.equal(await readFile(path, "utf8"), "last good");
      assert.deepEqual(await readdir(dir), ["sample"]);
    }
  } finally { await rm(dir, { recursive: true }); }
});

test("successful downloads replace atomically and record the actual checksum", async () => {
  const dir = await mkdtemp(join(tmpdir(), "deformguard-download-"));
  try {
    const result = await download("https://example.test/data", join(dir, "sample"), 8, async (_url, init) => {
      assert.ok(init?.signal);
      assert.equal(init?.redirect, "error");
      return new Response("hello");
    }, 5);
    assert.equal(result.bytes, 5);
    assert.equal(result.sha256, "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824");
    assert.equal(await readFile(join(dir, "sample"), "utf8"), "hello");
  } finally { await rm(dir, { recursive: true }); }
});
