import { describe, expect, it } from "vitest";
import { homepageFares } from "@/data/homepageFares";
import { organization, structuredDataForPath } from "@/data/structuredData";

describe("owner-confirmed homepage fares", () => {
  it("keeps Airport ↔ Athens at €85 / €100 for 5–7", () => {
    expect(homepageFares.find(fare => fare.key === "airportAthens")).toEqual({ key: "airportAthens", path: "/airport-transfer-athens", price: 85, upperPrice: 100, from: true });
  });
  it("keeps Centre ↔ Piraeus at €55", () => {
    expect(homepageFares.find(fare => fare.key === "centrePiraeus")?.price).toBe(55);
  });
  it("keeps Airport ↔ Piraeus at €100 / €110 for 5–7", () => {
    expect(homepageFares.find(fare => fare.key === "airportPiraeus")).toEqual({ key: "airportPiraeus", path: "/piraeus-port-transfer", price: 100, upperPrice: 110, from: true });
  });
  it("lists a flat €20 night surcharge", () => {
    expect(homepageFares.find(fare => fare.key === "night")).toEqual({ key: "night", price: 20, night: true });
  });
  it.each([["athens", 180], ["sounion", 350], ["nafplio", 500], ["delphi", 500], ["meteora", 800]] as const)("keeps %s at €%s per vehicle", (key, price) => {
    const fare = homepageFares.find(fare => fare.key === key);
    expect(fare?.price).toBe(price);
    expect(fare && "perVehicle" in fare && fare.perVehicle).toBe(true);
  });
});

describe("business identity in structured data", () => {
  it("uses exactly the legal brand without an alternate name", () => {
    expect(organization.name).toBe("H&A Tours EE");
    expect("alternateName" in organization).toBe(false);
  });
  it("identifies the new Instagram profile", () => {
    expect(organization.sameAs.filter(url => url.includes("instagram.com"))).toEqual(["https://www.instagram.com/hatoursee/"]);
  });
  it("arranges TouristTrips under the same business identity", () => {
    const graph = structuredDataForPath("/delphi-private-tour", false)?.["@graph"];
    const trip = graph?.find(item => item["@type"] === "TouristTrip");
    expect(trip && "description" in trip ? trip.description : undefined).toContain("arranged by H&A Tours EE.");
  });
});
import { calculatorFixedPrices, calculatorTieredPrices } from "@/data/homepageFares";
describe("shared fares feed the calculator", () => {
  it("uses the card prices", () => {
    expect(calculatorFixedPrices.athens_to_port).toBe(55);
    expect(calculatorFixedPrices.athens_sights).toBe(180);
    expect(calculatorTieredPrices.airport_to_port).toEqual({ upTo4: 100, fiveToSeven: 110 });
    expect(calculatorTieredPrices.airport_to_athens).toEqual({ upTo4: 85, fiveToSeven: 100 });
  });
});
