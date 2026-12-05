import { createInstance } from "i18next";
import { describe, expect, it } from "vitest";
import { bookingPolicy, cancellationFaq } from "@/data/bookingPolicy";
import en from "@/i18n/locales/en";
import el from "@/i18n/locales/el";
import de from "@/i18n/locales/de";
import es from "@/i18n/locales/es";
import fr from "@/i18n/locales/fr";
import itLocale from "@/i18n/locales/it";
import he from "@/i18n/locales/he";
import ar from "@/i18n/locales/ar";

for (const [language, locale] of Object.entries({ en, el, de, es, fr, it: itLocale, he, ar })) {
  describe(`booking rules in ${language}`, () => {
    async function translator() {
      const instance = createInstance();
      await instance.init({ lng: language, fallbackLng: false, resources: { [language]: { translation: locale } }, interpolation: { escapeValue: false } });
      return instance.t;
    }
    it("sets free transfer cancellation to 24 hours", async () => {
      expect(bookingPolicy.transferCancellationHours).toBe(24);
      const policy = cancellationFaq(await translator());
      expect(policy.a.match(/\d+/g)?.map(Number)[0]).toBe(24);
    });
    it("sets free day-trip cancellation to 48 hours", async () => {
      expect(bookingPolicy.dayTripCancellationHours).toBe(48);
      const policy = cancellationFaq(await translator());
      expect(policy.a.match(/\d+/g)?.map(Number)[1]).toBe(48);
    });
    it("sets luggage capacity to 7 suitcases", async () => {
      const t = await translator();
      expect(t("bookingInfo.luggage", { suitcases: bookingPolicy.maxSuitcases }).match(/\d+/g)?.map(Number)).toEqual([7]);
    });
    it("includes 1 hour of free waiting", async () => {
      const t = await translator();
      expect(t("bookingInfo.meetingPoint", { waitingHours: bookingPolicy.freeWaitingHours }).match(/\d+/g)?.map(Number)).toEqual([1]);
    });
  });
}
