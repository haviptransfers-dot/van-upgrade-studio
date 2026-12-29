import { describe, expect, it } from "vitest";
import { blogPosts, localizePost } from "@/data/blogPosts";
import en from "@/i18n/locales/en";
import el from "@/i18n/locales/el";
import de from "@/i18n/locales/de";
import es from "@/i18n/locales/es";
import fr from "@/i18n/locales/fr";
import it_ from "@/i18n/locales/it";
import he from "@/i18n/locales/he";
import ar from "@/i18n/locales/ar";

const locales = { en, el, de, es, fr, it: it_, he, ar } as Record<string, { seoContent: { homeTitle: string; homeDescription: string } }>;
const article = (slug: string, lang: string) => localizePost(blogPosts.find((p) => p.slug === slug)!, lang);
const piraeus = "athens-airport-to-piraeus-port-transport-options";
const seats = "child-car-seats-private-transfers-greece";
const banned = /20\d\d|LTD|Ltd|partner|socio|partenaire|συνεργάτ|שותף|شريك/i;

describe("owner SEO metadata (Dec 29)", () => {
  it("uses the exact English titles and descriptions", () => {
    expect(en.seoContent.homeTitle).toBe("VIP Transfers Athens | Mercedes Vito & V-Class | H&A Tours EE");
    expect(en.seoContent.homeDescription).toBe("Private chauffeur service in Athens with Mercedes Vito VIP or V-Class. Airport, port and hotel transfers, 24/7, tolls included. From €85. Book online or on WhatsApp.");
    expect(article(piraeus, "en").metaTitle).toBe("Athens Airport to Piraeus Port: Transport & Prices");
    expect(article(piraeus, "en").metaDescription).toBe("Private Mercedes van from €100 to your cruise terminal or ferry gate, tolls included. Book online or on WhatsApp, 24/7.");
    expect(article(seats, "en").metaTitle).toBe("Child Car Seats in Greece: Rules & Free Seats on Request");
    expect(article(seats, "en").metaDescription).toBe("Greek child car seat rules, and which seat suits your child. Baby, child and booster seats free on request in Athens with a private Mercedes van.");
  });

  it.each(Object.keys(locales))("%s keeps the fixed terms, no year and no banned words", (lang) => {
    const home = locales[lang].seoContent;
    expect(home.homeTitle).toContain("Mercedes Vito & V-Class | H&A Tours EE");
    for (const term of ["Mercedes Vito VIP", "V-Class", "WhatsApp", "€85", "24/7"]) expect(home.homeDescription).toContain(term);
    const port = article(piraeus, lang);
    for (const term of ["Mercedes", "€100", "WhatsApp", "24/7"]) expect(port.metaDescription).toContain(term);
    const seat = article(seats, lang);
    expect(seat.metaDescription).toContain("Mercedes");
    for (const page of [{ t: home.homeTitle, d: home.homeDescription }, { t: port.metaTitle, d: port.metaDescription }, { t: seat.metaTitle, d: seat.metaDescription }]) {
      expect(page.t.length).toBeLessThanOrEqual(62);
      expect(page.d.length).toBeLessThanOrEqual(165);
      expect(`${page.t} ${page.d}`).not.toMatch(banned);
    }
  });
});
