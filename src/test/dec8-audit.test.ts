import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en";
import el from "@/i18n/locales/el";
import de from "@/i18n/locales/de";
import es from "@/i18n/locales/es";
import fr from "@/i18n/locales/fr";
import itLocale from "@/i18n/locales/it";
import he from "@/i18n/locales/he";
import ar from "@/i18n/locales/ar";
import { homepageFares } from "@/data/homepageFares";
import { CONCIERGE_POLICY } from "../../supabase/functions/chat/concierge-prompt";
import { conciergeKnowledge } from "../../supabase/functions/chat/knowledge";
import childSeatArticle from "@/data/childSeatArticle.json";

const locales = { en, el, de, es, fr, it: itLocale, he, ar } as Record<string, any>;
const tours = ["athensTour", "sounionTour", "delphiTour", "nafplioTour", "meteoraTour"];
const tollItems: Record<string, string> = { en: "Tolls included", el: "Διόδια περιλαμβάνονται", de: "Mautgebühren inbegriffen", es: "Peajes incluidos", fr: "Péages inclus", it: "Pedaggi inclusi", he: "אגרות כביש כלולות", ar: "رسوم الطرق مشمولة" };

describe("December 8 audit content", () => {
  it("keeps every published fare unchanged", () => {
    expect(homepageFares.map((fare) => [fare.key, fare.price, "upperPrice" in fare ? fare.upperPrice : null])).toEqual([
      ["airportAthens", 85, 100], ["centrePiraeus", 55, null], ["airportPiraeus", 100, 110],
      ["lavrioAthens", 120, 130], ["lavrioPiraeus", 130, 140], ["airportLavrio", 95, 105], ["airportRafina", 85, 100], ["rafinaAthens", 85, 100],
      ["night", 20, null], ["athens", 180, null], ["sounion", 350, null], ["nafplio", 500, null],
      ["delphi", 500, null], ["meteora", 800, null],
    ]);
  });

  it("uses the exact new English payment, delay and group answers", () => {
    expect(en.homeFaq.items.aPayment).toBe("You pay however suits you: online with a secure payment link, by bank transfer, or in the vehicle with cash (euro) or by card on our portable POS terminal (Visa and Mastercard).");
    expect(en.homeFaq.items.aDeposit).toBe("To confirm a booking we may ask for a deposit of 20% of the total for transfers, or 10% of the total for private tours and day trips. The deposit is paid by payment link or bank transfer.");
    expect(en.homeFaq.items.aDelay).toBe("We track your flight or ship in real time and adjust the pickup to your actual arrival. There is no extra charge for reasonable delays, and 1 hour of free waiting is included.");
    expect(en.homeFaq.items.aGroups).toBe("Yes. We have 3 vans, so groups of 8 or more can travel together in several vehicles. Message us on WhatsApp with your group size, route and date and we will send you a quote.");
    expect(en.airportPage.faq[4].a).toContain("A 20% deposit may be requested for transfers (10% for private tours); it is not mandatory for standard transfers.");
  });

  it("uses the exact English included-price, group-note and chat wording", () => {
    expect(en.homeFaq.items.a4).toBe("The fixed price includes tolls, bottled water, complimentary Wi-Fi, flight or ship tracking, and meet & greet at the airport or port. Tolls are also included in our tour prices. Free child seats on request.");
    expect(en.calc.groupNote).toBe("Groups of 8 or more: ask us on WhatsApp for a quote.");
    expect(en.fleet.groupWhatsappMsg).toBe("Hello, we are a group of ___ people. Can I get a quote?");
    expect(en.chat.welcome).toBe("Hi! 👋 I'm Iris, your personal travel concierge at H&A Tours EE. Ask me about transfers, prices, tours or booking – I'm here 24/7.");
    expect(en.chat.teaser).toBe("Meet Iris – Your Personal Travel Concierge.");
    expect(en.chat.paymentInfo).toBe("💳 Payment: online with a payment link or bank transfer, or in the vehicle with cash (euro) or card on POS (Visa/Mastercard). Deposit by payment link: 20% of the total for transfers and 10% of the total for private tours/day trips.");
  });

  it.each(Object.entries(locales))("%s: includes tolls in all five tour lists and FAQ answers", (language, locale) => {
    for (const tour of tours) {
      expect(locale[tour].whatIncluded).toContain(tollItems[language]);
      expect(locale.seoUi.tourFaqs[tour][0].a).toContain(tollItems[language].split(" ")[0].replace("Διόδια", "διόδια").replace("Mautgebühren", "Mautgebühren").replace("Péages", "péages").replace("Pedaggi", "pedaggi").replace("Peajes", "peajes").replace("Tolls", "tolls").replace("אגרות", "אגרות").replace("رسوم", "رسوم"));
    }
    expect(locale.bookingInfo.tourIncludes).toContain(tollItems[language].split(" ")[0].replace("Διόδια", "διόδια").replace("Péages", "péages").replace("Pedaggi", "pedaggi").replace("Peajes", "peajes").replace("Tolls", "tolls"));
  });

  it.each(Object.entries(locales))("%s: has thirteen homepage FAQs and no Syntagma card", (_, locale) => {
    expect(Object.keys(locale.homeFaq.items)).toHaveLength(24);
    expect(locale.tours.items.syntagma).toBeUndefined();
    expect(locale.tours.items.acropolis.long).toMatch(/Syntagma|Συντάγματος|Syntagma-Platz|Syntagma|Syntagma|سينتاغما|סינטגמה/);
    expect(JSON.stringify(locale)).not.toMatch(/מקדם(?!ה)/);
  });

  it("gives Iris the published Rafina fares", () => {
    expect(CONCIERGE_POLICY).toContain("- Athens Airport ↔ Rafina Port: from €85 (€100 for 5–7 passengers).");
    expect(CONCIERGE_POLICY).toContain("- Athens ↔ Rafina Port: from €85 (€100 for 5–7 passengers).");
    expect(CONCIERGE_POLICY).toContain("Ports served with published prices: Piraeus, Rafina, Lavrio and Athens Airport.");
    expect(CONCIERGE_POLICY).toContain("Syntagma is a stop inside the Athens City Tour, not a separate tour");
  });
});
