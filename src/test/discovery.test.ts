import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const readPublic = (name: string) => readFileSync(`public/${name}`, "utf8");

describe("public AI discovery", () => {
  it("provides the root catalog as a Schema.org DataCatalog with downloadable datasets", () => {
    const catalog = JSON.parse(readPublic("ai-catalog.json"));
    expect(catalog["@context"]).toBe("https://schema.org");
    expect(catalog["@type"]).toBe("DataCatalog");
    expect(catalog.url).toBe("https://haviptransfers.gr/ai-catalog.json");
    expect(catalog.dataset).toHaveLength(1);
    expect(catalog.dataset[0]["@type"]).toBe("Dataset");
    expect(catalog.dataset[0].distribution[0].contentUrl).toBe("https://haviptransfers.gr/llms.txt");
    expect(catalog.dataset[0].distribution[0].encodingFormat).toBe("text/plain");
  });
  it("serves the requested catalog data rather than an HTML document", () => {
    expect(JSON.parse(readPublic(".well-known/ai-catalog.json"))).toEqual({
      specVersion: "1.0",
      host: {
        displayName: "H&A Tours EE",
        identifier: "haviptransfers.gr",
      },
      entries: [],
    });
  });

  it("excludes discovery requests before the external host SPA wildcard", () => {
    const rules = readPublic("_redirects").trim().split("\n");
    const fallback = rules.findIndex((rule) => rule.startsWith("/*"));
    for (const path of ["/llms.txt", "/ai-catalog.json", "/.well-known/ai-catalog.json", "/.well-known/*"]) {
      const index = rules.findIndex((rule) => rule.startsWith(`${path} `));
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(fallback);
    }
  });

  it("ships llms.txt as plain-text AI discovery content with the current business details", () => {
    const llms = readPublic("llms.txt");
    expect(llms.startsWith("# H&A Tours EE\n")).toBe(true);
    expect(llms).not.toMatch(/[\u0000\uFEFF]/);
    expect(llms).toContain("Mercedes Vito VIP");
    expect(llms).toContain("+30 694 939 3700");
    expect(llms).toContain("66 Afroditis str, Elliniko 167 77, Greece");
    expect(llms).toContain("from €85, €100 for 5–7 passengers");
    expect(llms).toContain("Night rate +€20 (00:00–05:00)");
    expect(llms).toContain("Athens ↔ Piraeus €55, Airport to Piraeus €100 (€110 for 5–7 passengers)");
    expect(llms).not.toMatch(/1[–-]4 (passengers|people)/);
    expect(llms).toContain("free child seats on request");
    expect(llms).not.toMatch(/free of charge/i);
    expect(llms).toContain("info@haviptransfers.gr");
    expect(llms).not.toContain("h.a.viptransfers@gmail.com");
  });

  it("serves llms.txt without a redirect and keeps robots.txt open to it", () => {
    const rule = readPublic("_redirects")
      .trim()
      .split("\n")
      .find((line) => line.startsWith("/llms.txt "));
    expect(rule?.split(/\s+/)).toEqual(["/llms.txt", "/llms.txt", "200"]);
    const robots = readPublic("robots.txt");
    expect(robots).toContain("User-agent: KeenableBot\nDisallow: /");
    expect(robots).toContain("User-agent: Keenable-User\nDisallow: /");
    const blocked = robots
      .split(/\n\s*\n/)
      .filter((block) => /Disallow: \//.test(block))
      .map((block) => block.match(/User-agent: (.+)/)?.[1]);
    expect(blocked).toEqual(["KeenableBot", "Keenable-User"]);
    expect(robots).toContain("User-agent: Googlebot\nAllow: /");
    expect(robots).toContain("Allow: /");
  });

  it("lists only public pages that exist in the sitemap", () => {
    const sitemap = readPublic("sitemap.xml");
    const links = [...readPublic("llms.txt").matchAll(/(https:\/\/haviptransfers\.gr\/[^)\s]*)/g)].map((match) => match[1]);
    expect(links.length).toBeGreaterThanOrEqual(5);
    for (const link of links) {
      expect(sitemap).toContain(`<loc>${link}</loc>`);
    }
  });
});
