// @vitest-environment node
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { renderPage } from "@/static-entry";
import { bookingServices } from "@/lib/transferBooking";
import en from "@/i18n/locales/en";
import el from "@/i18n/locales/el";
import de from "@/i18n/locales/de";
import es from "@/i18n/locales/es";
import fr from "@/i18n/locales/fr";
import itLocale from "@/i18n/locales/it";
import he from "@/i18n/locales/he";
import ar from "@/i18n/locales/ar";

const locales = { en, el, de, es, fr, it: itLocale, he, ar } as Record<string, any>;
const titles: Record<string, string> = {
  en: "Rafina Port Transfer from €85 | H&A Tours EE",
  el: "Transfer Λιμάνι Ραφήνας από €85 | H&A Tours EE",
  de: "Hafen Rafina Transfer ab €85 | H&A Tours EE",
  es: "Traslado Puerto Rafina desde €85 | H&A Tours EE",
  fr: "Transfert Port Rafina dès €85 | H&A Tours EE",
  it: "Transfer Porto Rafina da €85 | H&A Tours EE",
  he: "הסעה לנמל רפינה מ-€85 | H&A Tours EE",
  ar: "توصيل ميناء رافينا من €85 | H&A Tours EE",
};
const portNames: Record<string, string> = {
  en: "Rafina", el: "Ραφήνα", de: "Rafina", es: "Rafina",
  fr: "Rafina", it: "Rafina", he: "רפינה", ar: "رافينا",
};
const localized = (language: string, path: string) => `${language === "en" ? "" : `/${language}`}${path}`;
const documentFor = (body: string, head = "") => new JSDOM(`<!doctype html><html><head>${head}</head><body>${body}</body></html>`).window.document;

describe.each(Object.entries(locales))("Rafina SEO and UX in %s", (language, locale) => {
  it("adds the port-text and related links on the localized homepage", async () => {
    const homePath = localized(language, "/");
    const { body } = await renderPage(homePath);
    const document = documentFor(body);
    const rafinaHref = localized(language, "/rafina-port-transfer/");
    const lavrioHref = localized(language, "/lavrio-port-transfer/");
    const links = Array.from(document.querySelectorAll(`a[href="${rafinaHref}"]`)) as HTMLAnchorElement[];

    expect(links).toHaveLength(2);
    expect(links.map((link) => link.textContent)).toContain(portNames[language]);
    expect(links.map((link) => link.textContent)).toContain(locale.seoContent.rafinaLinkLabel);

    const related = (Array.from(document.querySelectorAll("section")) as HTMLElement[]).find(
      (section) => section.querySelector("h2")?.textContent === locale.seoContent.relatedHeading,
    );
    const lavrio = related?.querySelector(`a[href="${lavrioHref}"]`);
    expect(lavrio?.nextElementSibling?.textContent).toBe(locale.seoContent.rafinaLinkLabel);
    expect(lavrio?.nextElementSibling?.getAttribute("href")).toBe(rafinaHref);
  });

  it("uses the supplied title and starts only this page on Airport to Rafina at €85", async () => {
    const path = localized(language, "/rafina-port-transfer/");
    const { body, head } = await renderPage(path);
    const document = documentFor(body, head);
    const service = document.querySelector<HTMLSelectElement>('select[name="service"]');

    expect(document.title).toBe(titles[language]);
    expect(document.title.length).toBeLessThan(60);
    expect(document.querySelector("h1")?.textContent).toBe(locale.seoContent.rafinaH1);
    expect(service?.value).toBe("airport_to_rafina");
    expect(service?.selectedOptions[0]?.textContent).toBe(locale.calc.services.airport_to_rafina);
    expect((Array.from(service?.options ?? []) as HTMLOptionElement[]).map((option) => option.value)).toEqual(bookingServices);
    expect(document.querySelector('input[name="total-price"]')?.getAttribute("value")).toBe("€85");
    expect(document.querySelector('input[name="night-rate"]')?.getAttribute("value")).toBe("No");
    expect(document.querySelector('form[name="booking"]')?.getAttribute("data-netlify")).toBe("true");
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`https://haviptransfers.gr${path}`);
  });
});
