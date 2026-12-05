// @vitest-environment node
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { renderPage } from "@/static-entry";
import en from "@/i18n/locales/en";
import el from "@/i18n/locales/el";
import de from "@/i18n/locales/de";
import es from "@/i18n/locales/es";
import fr from "@/i18n/locales/fr";
import itLocale from "@/i18n/locales/it";
import he from "@/i18n/locales/he";
import ar from "@/i18n/locales/ar";

const policy = (locale: any) => ({ question: locale.bookingInfo.cancellationTitle, answer: locale.bookingInfo.cancellationText.replace("{{transferHours}}", "24").replace("{{dayTripHours}}", "48") });

const locales = { en, el, de, es, fr, it: itLocale, he, ar } as Record<string, any>;

describe.each(Object.entries(locales))("prerendered Piraeus page in %s", (language, locale) => {
  it("has only the six visible Piraeus FAQs and one word-for-word FAQPage schema", async () => {
    const path = language === "en" ? "/piraeus-port-transfer/" : `/${language}/piraeus-port-transfer/`;
    const { body, head } = await renderPage(path);
    const document = new JSDOM(`<!doctype html><html><head>${head}</head><body>${body}</body></html>`).window.document;
    const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]')) as HTMLElement[];
    const faqGraphs = scripts.map((script) => JSON.parse(script.textContent ?? "{}"))
      .filter((graph) => graph["@type"] === "FAQPage");

    expect(faqGraphs).toHaveLength(1);
    expect(faqGraphs[0].mainEntity).toEqual([...locale.seoContent.piraeusFaq, policy(locale)].map((item: any) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })));

    const visibleQuestions = (Array.from(document.querySelectorAll("h3")) as HTMLElement[]).map((item) => item.textContent);
    for (const item of locale.seoContent.piraeusFaq) expect(visibleQuestions).toContain(item.question);
    expect(visibleQuestions).not.toContain(locale.faq.items.q1);
    expect(document.querySelector("#faq")).toBeNull();
    expect(body).not.toContain(locale.faq.items.a1);
  });
});
