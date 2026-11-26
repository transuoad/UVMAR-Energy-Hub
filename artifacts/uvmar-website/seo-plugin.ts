import type { Plugin } from "vite";
import { pages, siteOrigin } from "./src/lib/seo";

const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
export function metadata(html: string, route: string) {
  const page = pages[route];
  const url = siteOrigin + (route === "/" ? "/" : route);
  const tags = `
    <meta name="description" content="${escape(page.description)}">
    <link rel="canonical" href="${url}">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${escape(page.title)}">
    <meta property="og:description" content="${escape(page.description)}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${siteOrigin}/opengraph.jpg">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escape(page.title)}">
    <meta name="twitter:description" content="${escape(page.description)}">
    <meta name="twitter:image" content="${siteOrigin}/opengraph.jpg">`;
  return html.replace(/<title>.*?<\/title>/, `<title>${escape(page.title)}</title>`).replace("</head>", `${tags}\n</head>`);
}

export function seoFiles(): Plugin {
  return {
    name: "uvmar-seo",
    enforce: "post",
    transformIndexHtml(html) { return metadata(html, "/"); },
    generateBundle(_options, bundle) {
      const index = bundle["index.html"];
      if (!index || index.type !== "asset") throw new Error("Missing index.html");
      // Strip the home metadata before emitting static per-route shells.
      const shell = String(index.source)
        .replace(/\s*<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g, "")
        .replace(/\s*<link rel="canonical"[^>]*>/g, "");
      for (const route of Object.keys(pages).filter((key) => key !== "/")) {
        this.emitFile({ type: "asset", fileName: `${route.slice(1)}/index.html`, source: metadata(shell, route) });
      }
      this.emitFile({
        type: "asset", fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.keys(pages).map((route) => `<url><loc>${siteOrigin}${route}</loc></url>`).join("")}</urlset>`,
      });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\nSitemap: ${siteOrigin}/sitemap.xml\n` });
    },
  };
}
