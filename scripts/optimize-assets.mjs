import sharp from "sharp";
import { readFile, writeFile } from "node:fs/promises";
import { filesIn, audit } from "./audit-assets.mjs";

const before = await audit();
for (const file of await filesIn("artifacts/uvmar-website/public")) {
  if (!/\.(png|jpe?g)$/i.test(file)) continue;
  // Do not alter the public engineering drawings/previews or supplied PDFs.
  if (file.includes("/solar-parks/")) continue;
  const input = await readFile(file);
  const image = sharp(input).rotate();
  const output = file.endsWith(".png")
    ? await image.png({ compressionLevel: 9, palette: true, quality: 90 }).toBuffer()
    : await image.resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  if (output.length < input.length) await writeFile(file, output);
}
console.log(JSON.stringify({ before, after: await audit() }, null, 2));
