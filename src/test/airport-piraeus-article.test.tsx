import { afterAll, describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { HelmetProvider, type HelmetServerState } from "react-helmet-async";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import BlogPost from "@/pages/BlogPost";
import { blogPosts, localizePost } from "@/data/blogPosts";

const slug = "athens-airport-to-piraeus-port-transport-options";
const target = "https://haviptransfers.gr/piraeus-port-transfer/";
const dictionaries = import.meta.glob("../i18n/locales/*.ts");
const originalCanUseDOM = HelmetProvider.canUseDOM;
HelmetProvider.canUseDOM = false;
afterAll(() => { HelmetProvider.canUseDOM = originalCanUseDOM; });

const sentences: Record<string, string> = {
  en: `For a fixed price from €100 (€110 for 5–7 passengers) in a Mercedes Vito VIP, see our [airport to Piraeus transfer](${target}).`,
  el: `Για σταθερή τιμή από €100 (€110 για 5–7 επιβάτες) με Mercedes Vito VIP, δείτε τη [μεταφορά από το αεροδρόμιο στον Πειραιά](${target}).`,
  de: `Für einen Festpreis ab €100 (€110 für 5–7 Passagiere) in einer Mercedes Vito VIP finden Sie Details zu unserem [Transfer vom Flughafen nach Piräus](${target}).`,
  es: `Por un precio fijo desde €100 (€110 para 5–7 pasajeros) en una Mercedes Vito VIP, consulta nuestro [traslado del aeropuerto al Pireo](${target}).`,
  fr: `Pour un prix fixe à partir de €100 (€110 pour 5–7 passagers) en Mercedes Vito VIP, consultez notre [transfert de l’aéroport au Pirée](${target}).`,
  it: `Per un prezzo fisso da €100 (€110 per 5–7 passeggeri) in una Mercedes Vito VIP, consulta il nostro [transfer dall'aeroporto al Pireo](${target}).`,
  he: `במחיר קבוע החל מ-€100 (€110 ל-5–7 נוסעים) ב-Mercedes Vito VIP, ראו את [שירות ההסעה משדה התעופה לפיראוס](${target}).`,
  ar: `للحصول على سعر ثابت يبدأ من €100 (€110 لـ5–7 ركاب) في سيارة Mercedes Vito VIP، راجع خدمة [النقل من المطار إلى بيرايوس](${target}).`,
};

const anchors: Record<string, string> = {
  en: "airport to Piraeus transfer",
  el: "μεταφορά από το αεροδρόμιο στον Πειραιά",
  de: "Transfer vom Flughafen nach Piräus",
  es: "traslado del aeropuerto al Pireo",
  fr: "transfert de l’aéroport au Pirée",
  it: "transfer dall'aeroporto al Pireo",
  he: "שירות ההסעה משדה התעופה לפיראוס",
  ar: "النقل من المطار إلى بيرايوس",
};

describe.each(Object.keys(sentences))("airport-to-Piraeus article in %s", (language) => {
  it("adds only the approved opening link and removes the small-group passenger label", async () => {
    const post = blogPosts.find((entry) => entry.slug === slug);
    const loader = dictionaries[`../i18n/locales/${language}.ts`];
    if (!post || !loader) throw new Error(`Missing article or dictionary for ${language}`);

    const localized = localizePost(post, language);
    const firstParagraph = localized.sections[0].paragraphs?.[0] ?? "";
    expect(firstParagraph.endsWith(` ${sentences[language]}`)).toBe(true);

    const articleText = JSON.stringify(localized.sections);
    expect(articleText).not.toMatch(/1[–-]4/);
    expect(articleText).not.toContain("+€10");
    expect(articleText).not.toContain("22:00–06:00");
    expect(articleText).toContain("€100");
    expect(articleText).toContain("€110");
    expect(articleText).toContain("+€20");
    expect(articleText).toContain("00:00–05:00");
    expect(articleText).toContain("H&A Tours EE");
    expect(articleText).not.toContain("H&A EE VIP Tours");
    expect(articleText).not.toContain("LTD");

    const dictionary = await loader() as { default: object };
    const i18n = createInstance();
    await i18n.init({
      lng: language,
      fallbackLng: false,
      resources: { [language]: { translation: dictionary.default } },
      interpolation: { escapeValue: false },
    });
    const context: { helmet?: HelmetServerState } = {};
    const html = renderToString(
      <HelmetProvider context={context}>
        <I18nextProvider i18n={i18n}>
          <MemoryRouter initialEntries={[`/blog/${slug}`]}>
            <Routes><Route path="/blog/:slug" element={<BlogPost />} /></Routes>
          </MemoryRouter>
        </I18nextProvider>
      </HelmetProvider>,
    );

    const document = new DOMParser().parseFromString(
      `<html><head>${context.helmet?.script.toString() ?? ""}</head><body>${html}</body></html>`,
      "text/html",
    );
    const link = Array.from(document.querySelectorAll("a")).find((item) => item.textContent === anchors[language]);
    const prefix = language === "en" ? "" : `/${language}`;
    expect(link?.getAttribute("href")).toBe(`${prefix}/piraeus-port-transfer/`);
    expect(document.querySelector("article section p")?.textContent).toContain(
      sentences[language].replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"),
    );
    expect(`${document.body.innerHTML} ${document.head.innerHTML}`).not.toMatch(/1[–-]4/);
  });
});
