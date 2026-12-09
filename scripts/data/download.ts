import { createHash } from "node:crypto";
import { mkdir, open, rename, rm } from "node:fs/promises";
import { dirname } from "node:path";

/** Bounded, atomic public download. A failure never replaces a complete file. */
export async function download(url: string, destination: string, maxBytes: number,
  fetcher: typeof fetch = fetch, expectedBytes?: number) {
  const deadline = Date.now() + 180_000;
  const response = await fetcher(url, { signal: AbortSignal.timeout(180_000), redirect: "error" });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  const length = response.headers.get("content-length");
  if (length && Number(length) > maxBytes) {
    await response.body.cancel();
    throw new Error("Download exceeds byte limit");
  }
  await mkdir(dirname(destination), { recursive: true });
  const temporary = `${destination}.part`;
  const file = await open(temporary, "wx");
  const hash = createHash("sha256");
  let bytes = 0;
  try {
    for await (const chunk of response.body) {
      if (Date.now() > deadline) throw new Error("Download time budget exceeded");
      bytes += chunk.length;
      if (bytes > maxBytes) throw new Error("Download exceeds byte limit");
      hash.update(chunk);
      await file.writeFile(chunk);
    }
    if (expectedBytes !== undefined && bytes !== expectedBytes) throw new Error("Unexpected download size");
    await file.close();
    await rename(temporary, destination);
    return { url, bytes, sha256: hash.digest("hex") };
  } catch (error) {
    await file.close();
    await rm(temporary, { force: true });
    throw error;
  }
}
