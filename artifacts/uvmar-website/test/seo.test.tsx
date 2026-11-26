import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { Route, Router } from "wouter";
import Seo from "../src/components/Seo";
import { pages, siteOrigin } from "../src/lib/seo";

afterEach(() => { cleanup(); document.head.innerHTML = ""; });

it.each(Object.keys(pages).filter((path) => path !== "/"))(
  "direct browser navigation to %s/ retains valid metadata and indexability",
  async (path) => {
    document.head.innerHTML = '<meta name="description"><meta property="og:title"><meta property="og:description"><meta property="og:url"><meta name="twitter:title"><meta name="twitter:description"><link rel="canonical">';
    window.history.replaceState(null, "", `${path}/`);
    render(<Router><Seo /><Route path={path}><h1>Valid public page</h1></Route></Router>);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Valid public page");
    await waitFor(() => expect(document.title).toBe(pages[path].title));
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`${siteOrigin}${path}`);
    expect(document.querySelector('meta[property="og:url"]')?.getAttribute("content")).toBe(`${siteOrigin}${path}`);
    expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("index,follow");
    expect(document.querySelector('meta[name="description"]')?.getAttribute("content")).toBe(pages[path].description);
  },
);
