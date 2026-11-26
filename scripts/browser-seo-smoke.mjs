import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";

const base = process.env.BROWSER_TEST_BASE_URL;
if (!base) throw new Error("Set BROWSER_TEST_BASE_URL to the running preview/staging site's base URL.");
const chromium = process.env.CHROMIUM_BINARY ?? "chromium";
// Check real JavaScript execution at the URLs Apache DirectorySlash produces.
for (const route of ["about", "services", "solar-park", "projects", "gallery", "contact"]) {
  const url = `${base.replace(/\/+$/, "")}/${route}/`;
  const browser = spawnSync(chromium, [
    "--headless", "--no-sandbox", "--disable-gpu", "--virtual-time-budget=4000", "--dump-dom", url,
  ], { encoding: "utf8", timeout: 45000, maxBuffer: 10 * 1024 * 1024 });
  if (browser.error || browser.status !== 0) throw new Error(`Browser failed for ${route}: ${browser.error?.message ?? browser.status}`);
  const html = browser.stdout;
  const shell = await readFile(`artifacts/uvmar-website/dist/public/${route}/index.html`, "utf8");
  const expectedTitle = shell.match(/<title>(.*?)<\/title>/)[1];
  assert.equal(html.match(/<title>(.*?)<\/title>/)?.[1], expectedTitle, `${route} title`);
  assert.ok(html.includes(`<link rel="canonical" href="https://uvmar.in/${route}">`), `${route} canonical`);
  assert.ok(html.includes('<meta name="robots" content="index,follow">'), `${route} indexability`);
  console.log(`PASS /${route}/: title, canonical and indexability`);
}
