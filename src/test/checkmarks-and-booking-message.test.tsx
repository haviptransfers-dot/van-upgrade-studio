import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import HomeExtraSections from "@/components/HomeExtraSections";
import en from "@/i18n/locales/en"; import el from "@/i18n/locales/el"; import de from "@/i18n/locales/de"; import es from "@/i18n/locales/es";
import fr from "@/i18n/locales/fr"; import itl from "@/i18n/locales/it"; import he from "@/i18n/locales/he"; import ar from "@/i18n/locales/ar";
const all = { en, el, de, es, fr, it: itl, he, ar } as Record<string, any>;
describe("homepage extra sections server HTML", () => {
  for (const [l, loc] of Object.entries(all)) it(`${l}: one ✓ per item, no svg`, () => {
    const html = renderToString(<MemoryRouter><HomeExtraSections sections={loc.homeExtra.sections} /></MemoryRouter>);
    expect(html).not.toContain("<svg");
    expect(html.match(/✓/g)).toHaveLength(8 + 8 + 7);
  });
});
