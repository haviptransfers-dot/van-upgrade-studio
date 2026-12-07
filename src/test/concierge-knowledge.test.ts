import { describe, expect, it } from "vitest";
import en from "../i18n/locales/en";
import { homepageFares } from "../data/homepageFares";
import { conciergeKnowledge } from "../../supabase/functions/chat/knowledge";

describe("Iris website knowledge", () => {
  it("keeps every transfer and tour fare synchronized with the calculator", () => {
    expect(conciergeKnowledge.fares).toEqual(homepageFares);
    expect(conciergeKnowledge.fares.find(f => f.key === "airportAthens")?.price).toBe(85);
    expect(conciergeKnowledge.fares.find(f => f.key === "night")?.price).toBe(20);
  });
  it.each([["Nafplio Private Tour", "Full Day (10 hours)"], ["Delphi Private Tour", "Full Day (10 hours)"], ["Meteora Private Tour", "Full Day (12 hours)"]])("preserves the confirmed duration of %s", (name, duration) => {
    expect(conciergeKnowledge.tours.find(tour => tour.title === name)?.durationVal).toBe(duration);
  });
  it("uses the actual homepage and shared FAQ information", () => {
    expect(conciergeKnowledge.homepageFaq).toEqual(en.homeFaq.items);
    expect(conciergeKnowledge.sharedFaq).toEqual(en.faq.items);
    expect(conciergeKnowledge.airport.faq).toEqual(en.airportPage.faq);
    expect(conciergeKnowledge.tourFaqs).toEqual(en.seoUi.tourFaqs);
  });
  it("retains transfer and day-trip cancellation windows", () => {
    expect(conciergeKnowledge.bookingPolicy.transferCancellationHours).toBe(24);
    expect(conciergeKnowledge.bookingPolicy.dayTripCancellationHours).toBe(48);
  });
});