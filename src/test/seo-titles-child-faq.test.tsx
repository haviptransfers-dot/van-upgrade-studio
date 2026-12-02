import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import en from "@/i18n/locales/en";
import el from "@/i18n/locales/el";
import de from "@/i18n/locales/de";
import es from "@/i18n/locales/es";
import fr from "@/i18n/locales/fr";
import it_ from "@/i18n/locales/it";
import he from "@/i18n/locales/he";
import ar from "@/i18n/locales/ar";
import { vipToursHub } from "@/data/vipToursHub";

const locales = { en, el, de, es, fr, it: it_, he, ar } as Record<string, any>;

describe("owner SEO text rules", () => {
  it.each(Object.keys(locales))("%s child seats page has 4 FAQs, no 'free' wording", (lang) => {
    const page = locales[lang].childSeatsPage;
    expect(page.faq).toHaveLength(4);
    expect(JSON.stringify(page)).not.toMatch(/free of charge|booking form/i);
    expect(`${locales[lang].seoContent.childTitle} | H&A`.length).toBeLessThanOrEqual(60);
  });

  it("FAQPage schema on the child seats page is built from the visible questions", () => {
    const src = readFileSync("src/pages/ChildSeatsPage.tsx", "utf8");
    expect(src).toContain("copy.faq.map");
    expect(src).toContain('"FAQPage"');
  });

  it("tours hub descriptions stay within 160 characters", () => {
    for (const copy of Object.values(vipToursHub as Record<string, { description: string }>)) {
      expect(copy.description.length).toBeLessThanOrEqual(160);
    }
  });
});
