import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import FAQ from "@/components/FAQ";
import en from "@/i18n/locales/en";
import el from "@/i18n/locales/el";
import de from "@/i18n/locales/de";
import es from "@/i18n/locales/es";
import fr from "@/i18n/locales/fr";
import itLocale from "@/i18n/locales/it";
import he from "@/i18n/locales/he";
import ar from "@/i18n/locales/ar";

const locales = { en, el, de, es, fr, it: itLocale, he, ar } as Record<string, any>;

const policy = (locale: any) => ({ question: locale.bookingInfo.cancellationTitle, answer: locale.bookingInfo.cancellationText.replace("{{transferHours}}", "24").replace("{{dayTripHours}}", "48") });

const items = (locale: any) =>
  [1, 2, 3, "Lavrio", "Rafina", 4, 5, 6, "Payment", "Deposit", "Delay", "Groups"].map((i) => ({
    question: locale.homeFaq.items[`q${i}`],
    answer: locale.homeFaq.items[`a${i}`],
  }));

async function renderHomeFaq(language: string, locale: any, home: boolean) {
  const i18n = createInstance();
  await i18n.init({
    lng: language,
    fallbackLng: false,
    resources: { [language]: { translation: locale } },
    interpolation: { escapeValue: false },
  });
  const html = renderToString(
    <I18nextProvider i18n={i18n}>
      <FAQ home={home} />
    </I18nextProvider>,
  );
  const container = document.createElement("div");
  container.innerHTML = html;
  const scripts = Array.from(container.querySelectorAll('script[type="application/ld+json"]')).map(
    (script) => JSON.parse(script.textContent ?? "{}"),
  );
  return {
    container,
    faqGraphs: scripts.filter((graph) => graph["@type"] === "FAQPage"),
    questions: Array.from(container.querySelectorAll("h3")).map((item) => item.textContent),
    answers: Array.from(container.querySelectorAll(home ? '[role="region"]' : "[data-prerendered-answer]")).map(
      (item) => item.textContent,
    ),
  };
}

describe("homepage FAQ and metadata in eight languages", () => {
  for (const [language, locale] of Object.entries(locales)) {
    it.each([[0, 13], [9, 18], [15, 36]])(`${language}: preserves the confirmed %i–%i kg seat group`, (min, max) => {
      const ranges = (text: string) => Array.from(text.matchAll(/(\d+)–(\d+) kg/g), match => [Number(match[1]), Number(match[2])]);
      expect(ranges(locale.homeFaq.items.a5)).toContainEqual([min, max]);
      expect(ranges(locale.seoContent.homeSections[3].paragraphs[0])).toContainEqual([min, max]);
    });
    it(`${language}: eleven approved Q&As, title about 60 and description about 160`, () => {
      const list = items(locale);
      expect(list.every((entry) => entry.question && entry.answer)).toBe(true);
      expect(Object.keys(locale.homeFaq.items)).toHaveLength(24);
      expect(locale.seoContent.homeTitle.length).toBeLessThanOrEqual(62);
      expect(locale.seoContent.homeDescription.length).toBeLessThanOrEqual(165);

      const haystack = JSON.stringify([locale.seoContent.homeTitle, locale.seoContent.homeDescription, locale.homeFaq]);
      expect(haystack).not.toMatch(/1[–-]4/);
      expect(haystack).not.toMatch(/LTD|Ltd/);
      expect(haystack).toContain("Mercedes Vito VIP");

      const [price, airport, piraeus, lavrio, rafina, included, seats, always] = list;
      for (const fare of ["€85", "€100", "+€20", "00:00", "05:00", "Mercedes Vito VIP"]) expect(rafina.answer).toContain(fare);
      for (const fare of ["€120", "€130", "€140", "€95", "€105", "+€20", "Mercedes Vito VIP"]) expect(lavrio.answer).toContain(fare);
      expect(price.answer).toContain("€85");
      expect(price.answer).toContain("€55");
      expect(price.answer).toContain("+€20");
      expect(price.answer).toContain("00:00");
      expect(price.answer).toContain("05:00");
      expect(airport.answer).toContain("€85");
      expect(airport.answer).toContain("€100");
      expect(piraeus.answer).toContain("€55");
      expect(piraeus.answer).toContain("€110");
      expect(included.answer).toMatch(/free|δωρεάν|kostenlose|gratis|gratuits|gratuiti|חינם|مجانية/i);
      expect(seats.answer).toMatch(/free|δωρεάν|kostenlose|gratis|gratuits|gratuiti|חינם|مجانية/i);
      expect(always.answer).toContain("H&A Tours EE");
      expect(always.answer).toContain("+€20");
    });

    it(`${language}: the homepage renders exactly those eleven Q&As plus cancellation in one FAQ graph`, async () => {
      const list = [...items(locale), policy(locale)];
      const rendered = await renderHomeFaq(language, locale, true);
      expect(rendered.faqGraphs).toHaveLength(1);
      expect(rendered.faqGraphs[0].mainEntity).toEqual(
        list.map((entry) => ({
          "@type": "Question",
          name: entry.question,
          acceptedAnswer: { "@type": "Answer", text: entry.answer },
        })),
      );
      expect(rendered.questions).toEqual(list.map((entry) => entry.question));
      expect(rendered.answers).toEqual(list.map((entry) => entry.answer));
      expect(rendered.container.querySelectorAll('[role="region"][data-state="closed"]')).toHaveLength(13);
      expect(rendered.container.querySelector("[data-prerendered-answer]")).toBeNull();
    });

    it(`${language}: other pages keep the shared eight Q&As`, async () => {
      const rendered = await renderHomeFaq(language, locale, false);
      expect(rendered.faqGraphs).toHaveLength(1);
      expect(rendered.faqGraphs[0].mainEntity).toHaveLength(9);
      expect(rendered.questions).toHaveLength(9);
      expect(rendered.questions).toEqual(
        [...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => locale.faq.items[`q${i}`]), policy(locale).question],
      );
    });
  }

  it("English homepage title and description are exact", () => {
    expect(en.seoContent.homeTitle).toBe("VIP Transfers Athens | Mercedes Vito & V-Class | H&A Tours EE");
    expect(en.seoContent.homeDescription).toBe(
      "Private chauffeur service in Athens with Mercedes Vito VIP or V-Class. Airport, port and hotel transfers, 24/7, tolls included. From €85. Book online or on WhatsApp.",
    );
  });
});
