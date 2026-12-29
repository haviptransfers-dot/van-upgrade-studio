import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en";
import el from "@/i18n/locales/el";
import de from "@/i18n/locales/de";
import es from "@/i18n/locales/es";
import fr from "@/i18n/locales/fr";
import it_ from "@/i18n/locales/it";
import he from "@/i18n/locales/he";
import ar from "@/i18n/locales/ar";

const locales = { en, el, de, es, fr, it: it_, he, ar } as Record<string, any>;

describe("homepage extra copy", () => {
  for (const [lng, l] of Object.entries(locales)) {
    it(`${lng}: two new FAQs, meta about 160, link phrases present`, () => {
      expect(l.homeExtra.faq).toHaveLength(4);
      expect(l.seoContent.homeDescription.length).toBeLessThanOrEqual(165);
      expect(l.seoContent.homeSections[0].paragraphs[0]).toContain(l.homeExtra.airportPhrase);
      expect(l.seoContent.homeSections[1].paragraphs[0]).toContain(l.homeExtra.portWord);
      expect(JSON.stringify(l.homeExtra)).not.toMatch(/V-Class|LTD|€/);
    });
  }
  it("English meta is exact", () => {
    expect(en.seoContent.homeTitle).toBe("VIP Transfers Athens | Mercedes Vito & V-Class | H&A Tours EE");
    expect(en.seoContent.homeDescription).toBe("Private chauffeur service in Athens with Mercedes Vito VIP or V-Class. Airport, port and hotel transfers, 24/7, tolls included. From €85. Book online or on WhatsApp.");
  });
});
