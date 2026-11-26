import { useEffect } from "react";
import { useLocation } from "wouter";
import { pages, siteOrigin } from "@/lib/seo";

export default function Seo() {
  const [location] = useLocation();
  useEffect(() => {
    // Apache DirectorySlash redirects generated route directories to /about/.
    // Keep metadata and canonical URLs consistent with slashless navigation.
    const pathname = location.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
    const page = pages[pathname];
    document.title = page?.title ?? "Page not found | UVMAR";
    const set = (selector: string, value: string, attribute = "content") => {
      document.querySelector(selector)?.setAttribute(attribute, value);
    };
    set('meta[name="description"]', page?.description ?? "The requested page could not be found.");
    set('meta[property="og:title"]', document.title);
    set('meta[property="og:description"]', page?.description ?? "Page not found.");
    const canonical = `${siteOrigin}${pathname}`;
    set('meta[property="og:url"]', canonical);
    set('link[rel="canonical"]', canonical, "href");
    set('meta[name="twitter:title"]', document.title);
    set('meta[name="twitter:description"]', page?.description ?? "Page not found.");
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) { robots = document.createElement("meta"); robots.name = "robots"; document.head.append(robots); }
    robots.content = page ? "index,follow" : "noindex,follow";
  }, [location]);
  return null;
}
