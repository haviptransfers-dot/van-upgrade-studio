import { describe, expect, it } from "vitest";
import en from "../i18n/locales/en";
import { homepageFares } from "../data/homepageFares";
import { conciergeKnowledge } from "../../supabase/functions/chat/knowledge";
import { SYSTEM_PROMPT } from "../../supabase/functions/chat/concierge-prompt";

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

describe("owner-approved live chat rules", () => {
  it("uses both confirmed vehicles, their shared capacities and Vito as the default", () => {
    expect(SYSTEM_PROMPT).toContain("Vehicles: Mercedes Vito VIP and Mercedes V-Class VIP");
    expect(SYSTEM_PROMPT).toMatch(/Both take up to 7 passengers and up to 7 suitcases/);
    expect(SYSTEM_PROMPT).toContain("Vito VIP is the default booking choice");
    expect(SYSTEM_PROMPT).toContain("ask which vehicle they prefer, Vito VIP or V-Class VIP (+€15 on transfers, +€50 on tours)");
    expect(SYSTEM_PROMPT).toContain("Mercedes V-Class VIP is a 2026 model, available on request");
    expect(SYSTEM_PROMPT).toMatch(/Fleet: 3 vans/);
  });
  it.each([
    ["Athens Airport ↔ Athens centre", "from €85, or €100 for 5–7 passengers"],
    ["Athens ↔ Piraeus Port", "€55"],
    ["Athens Airport ↔ Piraeus Port", "from €100, or €110 for 5–7 passengers"],
  ])("retains the approved fare for %s", (route, fare) => {
    expect(SYSTEM_PROMPT).toContain(`${route}: ${fare}.`);
  });
  it("adds €20 once per trip through 05:00 and retains the €120 example", () => {
    expect(SYSTEM_PROMPT).toMatch(/\+€20 per trip \(not per person\)/);
    expect(SYSTEM_PROMPT).toMatch(/00:00 and 05:00 inclusive/);
    expect(SYSTEM_PROMPT).toMatch(/no night surcharge at 05:01/);
    expect(SYSTEM_PROMPT).toMatch(/6 passengers, airport to centre at 01:00 = €100 \+ €20 = €120/);
    expect(SYSTEM_PROMPT).toContain("V-Class VIP, 2 passengers, airport to centre at 01:00 = €100 + €20 = €120");
  });
  it.each([
    ["Athens Airport ↔ Athens centre", "from €100, or €115 for 5–7 passengers"],
    ["Athens ↔ Piraeus Port", "€70"],
    ["Athens Airport ↔ Piraeus Port", "from €115, or €125 for 5–7 passengers"],
    ["Lavrio Port ↔ Athens", "from €135 (€145 for 5–7 passengers)"],
    ["Lavrio Port ↔ Piraeus", "from €145 (€155 for 5–7 passengers)"],
    ["Athens Airport ↔ Lavrio Port", "from €110 (€120 for 5–7 passengers)"],
    ["Athens Airport ↔ Rafina Port", "from €100 (€115 for 5–7 passengers)"],
    ["Athens ↔ Rafina Port", "from €100 (€115 for 5–7 passengers)"],
  ])("quotes the V-Class VIP transfer fare for %s", (route, fare) => {
    expect(SYSTEM_PROMPT).toContain(`${route}: ${fare}.`);
  });
  it.each([
    ["Athens City Tour", 180, 3], ["Cape Sounion", 350, 5],
    ["Nafplio", 500, 10], ["Delphi", 500, 10], ["Meteora", 800, 12],
  ])("keeps %s at €%s for %s hours per vehicle", (tour, price, hours) => {
    expect(SYSTEM_PROMPT).toContain(`${tour}: €${price}, ${hours} hours`);
    expect(SYSTEM_PROMPT).toMatch(/Private tours, price per vehicle/);
  });
  it.each([
    ["Athens City Tour", 230, 3], ["Cape Sounion", 400, 5],
    ["Nafplio", 550, 10], ["Delphi", 550, 10], ["Meteora", 850, 12],
  ])("quotes the V-Class VIP fare for %s", (tour, price, hours) => {
    expect(SYSTEM_PROMPT).toContain(`${tour}: V-Class VIP €${price}, ${hours} hours`);
  });
  it("offers online and in-vehicle payments and may request the confirmed deposit rates", () => {
    expect(SYSTEM_PROMPT).toMatch(/online with a secure payment link, by bank transfer, or in the vehicle with cash \(euro\) or card on the portable POS/);
    expect(SYSTEM_PROMPT).toMatch(/deposit of 20% of the total for transfers or 10% for private tours\/day trips may be requested/);
    expect(SYSTEM_PROMPT).toContain("If asked whether a deposit is mandatory, say the team confirms it when the booking is made.");
  });
  it("adds the flat €20 night rate per trip: 2 passengers at 01:00 = €105", () => {
    expect(SYSTEM_PROMPT).toContain("2 passengers, airport to centre at 01:00 = €85 + €20 = €105");
  });
  it("keeps the 24-hour transfer and 48-hour day-trip cancellation windows", () => {
    expect(SYSTEM_PROMPT).toMatch(/24 hours before pickup for transfers, 48 hours before for day trips/);
  });
  it("retains one hour of free waiting and no reasonable-delay charge", () => {
    expect(SYSTEM_PROMPT).toMatch(/1 hour of free waiting is included, and there is no extra charge for reasonable delays/);
  });
  it("excludes obsolete tier, night-rate and contact facts from the actual prompt", () => {
    expect(SYSTEM_PROMPT).not.toMatch(/1[–-]4 (passengers|people)|€10 per person|22:00[–-]06:00|@gmail\.com|LTD/i);
  });
});