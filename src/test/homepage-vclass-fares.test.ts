// @vitest-environment node
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { renderPage } from "@/static-entry";

const expectedFares = {
  airportAthens: { vito: [85, 100], vclass: [100, 115] },
  centrePiraeus: { vito: [55], vclass: [70] },
  airportPiraeus: { vito: [100, 110], vclass: [115, 125] },
  lavrioAthens: { vito: [120, 130], vclass: [135, 145] },
  lavrioPiraeus: { vito: [130, 140], vclass: [145, 155] },
  airportLavrio: { vito: [95, 105], vclass: [110, 120] },
  airportRafina: { vito: [85, 100], vclass: [100, 115] },
  rafinaAthens: { vito: [85, 100], vclass: [100, 115] },
  athens: { vito: [180], vclass: [230] },
  sounion: { vito: [350], vclass: [400] },
  nafplio: { vito: [500], vclass: [550] },
  delphi: { vito: [500], vclass: [550] },
  meteora: { vito: [800], vclass: [850] },
} as const;

describe.each(["en", "el", "de", "es", "fr", "it", "he", "ar"])("homepage vehicle fares in %s", language => {
  it("shows the exact Vito VIP and V-Class VIP price for every route and tour", async () => {
    const { body } = await renderPage(`${language === "en" ? "" : `/${language}`}/`);
    const document = new JSDOM(body).window.document;
    const list = document.querySelector("[data-homepage-fares]");

    expect(list?.textContent).toContain("Mercedes Vito VIP");
    expect(list?.textContent).toContain("Mercedes V-Class VIP");
    for (const [key, vehicles] of Object.entries(expectedFares)) {
      const card = list?.querySelector(`[data-fare-key="${key}"]`);
      expect(card, key).not.toBeNull();
      for (const [vehicle, amounts] of Object.entries(vehicles)) {
        const price = card?.querySelector(`[data-vehicle-price="${vehicle}"]`);
        expect(price?.textContent, `${key} ${vehicle}`).toContain(vehicle === "vito" ? "Vito VIP" : "V-Class VIP");
        for (const amount of amounts) expect(price?.textContent, `${key} ${vehicle} €${amount}`).toContain(`€${amount}`);
      }
    }
  });
});
