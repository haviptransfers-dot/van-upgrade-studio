import { afterAll, describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { HelmetProvider, type HelmetServerState } from "react-helmet-async";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import BlogPost from "@/pages/BlogPost";
import { blogPosts, localizePost } from "@/data/blogPosts";

const dictionaries = import.meta.glob("../i18n/locales/*.ts");
const slug = "private-transfer-athens-airport-to-hotel";
const originalCanUseDOM = HelmetProvider.canUseDOM;
HelmetProvider.canUseDOM = false;
afterAll(() => { HelmetProvider.canUseDOM = originalCanUseDOM; });

describe("airport-to-hotel FAQ discovery in eight languages", () => {
  it.each(["en", "el", "de", "es", "fr", "it", "he", "ar"])("%s exposes one matching FAQ graph and synchronized descriptions", async (language) => {
    const loader = dictionaries[`../i18n/locales/${language}.ts`];
    const post = blogPosts.find((entry) => entry.slug === slug);
    if (!loader || !post) throw new Error(`Missing article or dictionary for ${language}`);
    const dictionary = await loader() as { default: object };
    const instance = createInstance();
    await instance.init({ lng: language, fallbackLng: false, resources: { [language]: { translation: dictionary.default } }, interpolation: { escapeValue: false } });
    const context: { helmet?: HelmetServerState } = {};
    const html = renderToString(
      <HelmetProvider context={context}>
        <I18nextProvider i18n={instance}>
          <MemoryRouter initialEntries={[`/blog/${slug}`]}>
            <Routes><Route path="/blog/:slug" element={<BlogPost />} /></Routes>
          </MemoryRouter>
        </I18nextProvider>
      </HelmetProvider>,
    );
    if (!context.helmet) throw new Error("Missing rendered article metadata");
    const document = new DOMParser().parseFromString(`<html><head>${context.helmet.meta.toString()}${context.helmet.script.toString()}</head><body>${html}</body></html>`, "text/html");
    const graphs = Array.from(document.querySelectorAll('script[type="application/ld+json"]'), (script) => JSON.parse(script.textContent ?? "{}"));
    const faqs = graphs.filter((graph) => graph["@type"] === "FAQPage");
    expect(faqs).toHaveLength(1);
    expect(faqs[0].inLanguage).toBe(language);
    const localized = localizePost(post, language);
    const expected = localized.sections.filter((section) => section.faq);
    expect(faqs[0].mainEntity).toEqual(expected.map((section) => ({
      "@type": "Question", name: section.subheading,
      acceptedAnswer: { "@type": "Answer", text: section.paragraphs?.[0] },
    })));
    const discoverableAnswers = Array.from(document.querySelectorAll("[data-prerendered-answer]"), (answer) => answer.textContent);
    expect(discoverableAnswers).toEqual(faqs[0].mainEntity.map((question: { acceptedAnswer: { text: string } }) => question.acceptedAnswer.text));
    for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) {
      expect(document.querySelectorAll(selector)).toHaveLength(1);
      expect(document.querySelector(selector)?.getAttribute("content")).toBe(localized.metaDescription);
    }
  });
});