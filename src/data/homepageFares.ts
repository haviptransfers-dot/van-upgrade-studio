/** Owner-confirmed fares: single source for the homepage "Prices & Routes" cards and the price calculator. */
export const homepageFares = [
  { key: "airportAthens", path: "/airport-transfer-athens", price: 85, upperPrice: 100, from: true },
  { key: "centrePiraeus", path: "/piraeus-port-transfer", price: 55 },
  { key: "airportPiraeus", path: "/piraeus-port-transfer", price: 100, upperPrice: 110, from: true },
  { key: "night", price: 20, night: true },
  { key: "athens", path: "/athens-city-tour", price: 180, perVehicle: true, duration: "threeHours" },
  { key: "sounion", path: "/cape-sounion-tour", price: 350, perVehicle: true, duration: "fiveHours" },
  { key: "nafplio", path: "/nafplio-private-tour", price: 500, perVehicle: true, duration: "nafplioFullDay" },
  { key: "delphi", path: "/delphi-private-tour", price: 500, perVehicle: true, duration: "delphiFullDay" },
  { key: "meteora", path: "/meteora-private-tour", price: 800, perVehicle: true, duration: "meteoraFullDay" },
] as const;

type FareKey = (typeof homepageFares)[number]["key"];
const fare = (key: FareKey) => {
  const value = homepageFares.find((f) => f.key === key);
  if (!value) throw new Error(`Missing fare: ${key}`);
  return value;
};
const tier = (key: FareKey) => {
  const f = fare(key) as { price: number; upperPrice: number };
  return { upTo4: f.price, fiveToSeven: f.upperPrice };
};

/** Calculator prices derived from the fares above. */
export const calculatorFixedPrices = {
  sounio: fare("sounion").price,
  athens_sights: fare("athens").price,
  port_to_athens: fare("centrePiraeus").price,
  athens_to_port: fare("centrePiraeus").price,
  nafplio: fare("nafplio").price,
  meteora: fare("meteora").price,
  delphi: fare("delphi").price,
};
export const calculatorTieredPrices = {
  airport_to_athens: tier("airportAthens"),
  athens_to_airport: tier("airportAthens"),
  airport_to_port: tier("airportPiraeus"),
  port_to_airport: tier("airportPiraeus"),
};
export const NIGHT_SURCHARGE = fare("night").price;
