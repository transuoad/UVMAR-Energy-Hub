import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const root = "artifacts/uvmar-website/public";
export async function filesIn(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => entry.isDirectory()
    ? filesIn(path.join(dir, entry.name)) : path.join(dir, entry.name)))).flat();
}
export async function audit() {
  const files = await filesIn(root);
  const hashes = new Map();
  let bytes = 0;
  for (const file of files) {
    bytes += (await stat(file)).size;
    const hash = createHash("sha256").update(await readFile(file)).digest("hex");
    hashes.set(hash, [...(hashes.get(hash) ?? []), file.slice(root.length)]);
  }
  return { files: files.length, bytes, duplicateGroups: [...hashes.values()].filter((group) => group.length > 1) };
}
if (process.argv[1]?.endsWith("audit-assets.mjs")) console.log(JSON.stringify(await audit(), null, 2));
