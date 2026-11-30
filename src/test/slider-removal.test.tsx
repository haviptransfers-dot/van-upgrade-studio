import { existsSync, readFileSync, readdirSync } from "node:fs";
import { MemoryRouter } from "react-router-dom";
import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import manifest from "@/assets/imageManifest.json";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    i18n: {
      language: "en",
      resolvedLanguage: "en",
      getResource: () => null,
    },
    t: (key: string, options?: { returnObjects?: boolean }) =>
      options?.returnObjects ? [] : key,
  }),
}));

import HomeSections from "@/components/HomeSections";

const LANGUAGES = ["en", "el", "de", "es", "fr", "it", "he", "ar"];
const SLIDER_TEXT = ["Step Inside Luxury", "Crafted in Detail", "Anywhere in Greece", "Space to Unwind", "01 / 04", "04 / 04"];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("homepage slider removal", () => {
  it("deletes the slider component and its section from the homepage tree", () => {
    expect(existsSync("src/components/Showcase.tsx")).toBe(false);
    const home = readFileSync("src/components/HomeSections.tsx", "utf8");
    expect(home).not.toMatch(/Showcase/);
    expect(home).not.toContain("h-[240vh]");
    expect(home).not.toContain("min-h-[1760px]");
    expect(home).not.toContain("md:h-[400vh]");
    // the section that followed the slider is still rendered, so no gap is left behind
    expect(home).toContain("<PhotoWall />");
  });

  it("deletes all four slider photos from assets, hosted copies and the manifest", () => {
    expect(existsSync("src/assets/showcase-4.webp")).toBe(false);
    const assets = readdirSync("src/assets", { recursive: true }).map(String);
    expect(assets.filter((name) => name.includes("showcase-4"))).toEqual([]);
    const hosted = readdirSync("public/static-media").filter((name) => name.includes("showcase-4"));
    expect(hosted).toEqual([]);
    expect(Object.keys(manifest)).not.toContain("showcase-4.webp");
  });

  it("keeps the three photos that still back other homepage sections", () => {
    const home = readFileSync("src/components/HomeSections.tsx", "utf8");
    for (const n of [1, 2, 3]) {
      expect(home).toContain(`@/assets/showcase-${n}.webp`);
      expect(existsSync(`src/assets/showcase-${n}.webp`)).toBe(true);
      expect(Object.keys(manifest)).toContain(`showcase-${n}.webp`);
    }
  });

  it("removes the slider wording from every language file", () => {
    for (const language of LANGUAGES) {
      const locale = readFileSync(`src/i18n/locales/${language}.ts`, "utf8");
      expect(locale, language).not.toContain("showcaseSlides");
      for (const text of SLIDER_TEXT) expect(locale, language).not.toContain(text);
    }
  });

  it("renders the homepage without any slider content or placeholder", () => {
    vi.stubGlobal("IntersectionObserver", class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    const { container } = render(<MemoryRouter><HomeSections home /></MemoryRouter>);
    const html = container.innerHTML;
    for (const text of SLIDER_TEXT) expect(html).not.toContain(text);
    expect(html).not.toContain("h-[240vh]");
    // the page still renders its other sections
    expect(screen.getByText("+30 694 939 3700")).toBeTruthy();
  });
});
