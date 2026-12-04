// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { multilingualPlugin } from "../../multilingualPlugin";
import { notFoundDocument, notFoundCopy } from "@/lib/notFoundDocument";
import { LANGUAGES, localizedPath } from "@/lib/languagePaths";

describe("unknown and malformed public URLs", () => {
  for (const language of LANGUAGES) {
    for (const suffix of ["/random-nonexistent-page", "/about&gsessionid=example"]) {
      it(`${language} ${suffix}: HTTP 404 with a localized not-found document`, async () => {
        let handler: any;
        const plugin = multilingualPlugin();
        const configure = plugin.configureServer as (server: any) => void;
        configure({ middlewares: { use: (callback: any) => { handler = callback; } } });
        const path = localizedPath(suffix, language);
        let body = "";
        const headers: Record<string, string> = {};
        const response = { statusCode: 200, setHeader: (key: string, value: string) => { headers[key] = value; }, end: (value: string) => { body = value; } };
        await handler({ url: path }, response, () => { throw new Error("Unknown page fell through to SPA fallback"); });
        expect(response.statusCode).toBe(404);
        expect(headers["Content-Type"]).toBe("text/html; charset=utf-8");
        expect(body).toBe(notFoundDocument(path));
        expect(body).toContain(notFoundCopy[language].title);
        expect(body).not.toContain("<script");
      });
    }
  }

  it("Netlify unknown-path fallbacks return 404 without forcing existing pages", () => {
    const rules = readFileSync("public/_redirects", "utf8");
    expect(rules).not.toMatch(/\/\*\s+\/index\.html\s+200/);
    expect(rules).toContain("/*    /404.html   404");
    for (const language of LANGUAGES.filter((lang) => lang !== "en")) {
      expect(rules).toContain(`/${language}/*    /${language}/404.html   404`);
    }
  });
});