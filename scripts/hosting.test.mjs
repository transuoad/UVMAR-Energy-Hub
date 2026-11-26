import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile, readdir } from "node:fs/promises";
const root = "artifacts/uvmar-website/dist/public";

test("production pages have unique crawlable metadata for the client domain", async () => {
  const titles = new Set();
  for (const route of ["", "about/", "services/", "solar-park/", "projects/", "gallery/", "contact/"]) {
    const html = await readFile(`${root}/${route}index.html`, "utf8");
    const title = html.match(/<title>(.*?)<\/title>/)[1];
    assert.ok(!titles.has(title));
    titles.add(title);
    assert.equal((html.match(/name="description"/g) ?? []).length, 1);
    assert.equal((html.match(/rel="canonical"/g) ?? []).length, 1);
    assert.match(html, /https:\/\/uvmar.in/);
    assert.match(html, /property="og:title"/);
    assert.doesNotMatch(html, /fonts.googleapis|maximum-scale|replit-dev-banner|replit-error/);
  }
  assert.match(await readFile(`${root}/sitemap.xml`, "utf8"), /https:\/\/uvmar.in\/solar-park/);
  assert.match(await readFile(`${root}/robots.txt`, "utf8"), /Sitemap:/);
});
test("production build retains all five approved PDFs and excludes source documents", async () => {
  const pdfs = await readdir(`${root}/documents/solar-parks`);
  assert.equal(pdfs.filter((file) => file.endsWith(".pdf")).length, 5);
  const listing = await readdir(root);
  assert.ok(!listing.includes("attached_assets"));
  assert.ok(!listing.includes(".env"));
  const headers = await readFile(`${root}/.htaccess`, "utf8");
  assert.match(headers, /Content-Security-Policy/);
  assert.match(headers, /script-src 'self'/);
  assert.match(headers, /RewriteRule \^api/);
});
test("shipped scripts contain no development overlay or external font requests", async () => {
  const files = await readdir(`${root}/assets`);
  for (const file of files.filter((file) => /\.(js|css)$/.test(file))) {
    const content = await readFile(`${root}/assets/${file}`, "utf8");
    assert.doesNotMatch(content, /fonts\.googleapis\.com|fonts\.gstatic\.com|replit-error-modal|cartographer/);
  }
  assert.ok(files.some((file) => file.endsWith(".woff2")));
});
