import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sitemapXml } from "../../sitemapXml";
import { seoRoutes } from "../seoRoutes";

const DOMAIN = "https://haviptransfers.gr";
const sitemap = readFileSync("public/sitemap.xml", "utf8");
const robots = readFileSync("public/robots.txt", "utf8");
const appSource = readFileSync("src/App.tsx", "utf8");

const blogSlugs = [
  ...(readFileSync("src/data/blogPosts.ts", "utf8") + readFileSync("src/data/nafplio.ts", "utf8")).matchAll(/slug:\s*"([^"]+)"/g),
].map((match) => match[1]);

const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

describe("sitemap.xml automated checks", () => {
  it("is a valid XML urlset with the sitemap namespace", () => {
    expect(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">');
    expect(sitemap.trim().endsWith("</urlset>")).toBe(true);
    expect(locs.length).toBeGreaterThan(0);
  });

  it("matches exactly what the build plugin generates from current routes and articles", () => {
    expect(sitemapXml(blogSlugs)).toBe(sitemap);
  });

  it("uses only absolute https URLs on the correct domain", () => {
    for (const loc of locs) {
      expect(loc.startsWith(`${DOMAIN}/`)).toBe(true);
      expect(loc).not.toContain("http://");
      expect(loc).not.toContain("lovable.app");
    }
  });

  it("has no duplicate URLs", () => {
    expect(new Set(locs).size).toBe(locs.length);
  });

  it("covers every public route declared in the app", () => {
    const declared = [...appSource.matchAll(/path="([^"]+)"/g)]
      .map((match) => match[1])
      .filter((route) => route !== "*" && !route.includes(":"));
    for (const route of declared) expect(locs).toContain(`${DOMAIN}${route.replace(/\/+$/, "")}/`);
    for (const route of seoRoutes) expect(locs).toContain(`${DOMAIN}${route.path.replace(/\/+$/, "")}/`);
  });

  it("covers every blog article", () => {
    expect(blogSlugs.length).toBeGreaterThan(0);
    for (const slug of blogSlugs) expect(locs).toContain(`${DOMAIN}/blog/${slug}/`);
  });

  it("excludes non-public and parameterized routes", () => {
    expect(sitemap).not.toContain(":slug");
    expect(sitemap).not.toContain("*");
    expect(sitemap).not.toContain("/not-found");
    expect(sitemap).not.toContain("/404");
  });

  it("uses recorded content-change dates for the child-seat article and every localized page", () => {
    const pageDates = JSON.parse(readFileSync("src/data/pageLastmod.json", "utf8")) as Record<string, string>;
    const articleDates = JSON.parse(readFileSync("src/data/articleLastmod.json", "utf8")) as Record<string, string>;
    const changed = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)];
    expect(changed).toHaveLength(8 + Object.keys(pageDates).length);
    for (const [, loc, date] of changed) {
      const path = loc.replace(DOMAIN, "");
      if (path.includes("/blog/child-car-seats-private-transfers-greece/")) expect(date).toBe(articleDates["child-car-seats-private-transfers-greece"]);
      else expect(pageDates[path]).toBe(date);
    }
    expect(pageDates["/airport-transfer-athens/"]).toBe("2026-12-08");
    expect(pageDates["/lavrio-port-transfer/"]).toBe("2026-12-08");
    expect(pageDates["/privacy-policy/"]).toBe("2026-12-08");
  });
});

describe("robots.txt automated checks", () => {
  it("references the sitemap on the correct domain", () => {
    expect(robots).toContain(`Sitemap: ${DOMAIN}/sitemap.xml`);
  });

  it("allows crawling of the whole site", () => {
    expect(robots).toMatch(/User-agent: \*\s*\nAllow: \//);
    expect(robots.replace(/User-agent: Keenable\S*\s*\nDisallow: \/\s*/g, "")).not.toMatch(/Disallow: \//);
  });

  it("blocks KeenableBot from the whole site", () => {
    expect(robots).toMatch(/User-agent: KeenableBot\s*\nDisallow: \//);
  });

  it("blocks Keenable-User from the whole site", () => {
    expect(robots).toMatch(/User-agent: Keenable-User\s*\nDisallow: \/(\s|$)/);
  });
});
