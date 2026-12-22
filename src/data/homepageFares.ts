/** Owner-confirmed fares: single source for the homepage "Prices & Routes" cards and the price calculator. */
export const homepageFares = [
  { key: "airportAthens", path: "/airport-transfer-athens", price: 85, upperPrice: 100, from: true },
  { key: "centrePiraeus", path: "/piraeus-port-transfer", price: 55 },
  { key: "airportPiraeus", path: "/piraeus-port-transfer", price: 100, upperPrice: 110, from: true },
  { key: "lavrioAthens", path: "/lavrio-port-transfer", price: 120, upperPrice: 130, from: true },
  { key: "lavrioPiraeus", path: "/lavrio-port-transfer", price: 130, upperPrice: 140, from: true },
  { key: "airportLavrio", path: "/lavrio-port-transfer", price: 95, upperPrice: 105, from: true },
  { key: "airportRafina", price: 85, upperPrice: 100, from: true },
  { key: "rafinaAthens", price: 85, upperPrice: 100, from: true },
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
  lavrio_to_athens: tier("lavrioAthens"),
  athens_to_lavrio: tier("lavrioAthens"),
  lavrio_to_port: tier("lavrioPiraeus"),
  port_to_lavrio: tier("lavrioPiraeus"),
  airport_to_lavrio: tier("airportLavrio"),
  lavrio_to_airport: tier("airportLavrio"),
  rafina_to_athens: tier("rafinaAthens"),
  athens_to_rafina: tier("rafinaAthens"),
  airport_to_rafina: tier("airportRafina"),
  rafina_to_airport: tier("airportRafina"),
};
/** Owner rule (Dec 22 2026): V-Class VIP costs the Vito VIP fare plus a fixed supplement. */
export const bookingVehicles = [
  { key: "vito", name: "Mercedes Vito VIP", label: "Vito VIP", transfer: 0, tour: 0 },
  { key: "vclass", name: "Mercedes V-Class VIP", label: "V-Class VIP", transfer: 15, tour: 50 },
] as const;
export type BookingVehicle = (typeof bookingVehicles)[number]["key"];
/** "From" price on the vehicle cards: the airport–Athens base fare plus the vehicle's transfer supplement. */
export const vehicleFromPrice = (key: BookingVehicle) => fare("airportAthens").price + bookingVehicles.find((v) => v.key === key)!.transfer;
export const NIGHT_SURCHARGE = fare("night").price;
