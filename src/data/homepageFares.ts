/** Owner-confirmed public fare summary; transfers retain their passenger tiers. */
export const homepageFares = [
  { key: "airportAthens", path: "/airport-transfer-athens", price: 85, upperPrice: 100, from: true },
  { key: "centrePiraeus", path: "/piraeus-port-transfer", price: 55 },
  { key: "airportPiraeus", path: "/piraeus-port-transfer", price: 100, upperPrice: 110 },
  { key: "night", price: 20, night: true },
  { key: "athens", path: "/athens-city-tour", price: 180, perVehicle: true },
  { key: "sounion", path: "/cape-sounion-tour", price: 350, perVehicle: true },
  { key: "nafplio", path: "/nafplio-private-tour", price: 500, perVehicle: true },
  { key: "delphi", path: "/delphi-private-tour", price: 500, perVehicle: true },
  { key: "meteora", path: "/meteora-private-tour", price: 800, perVehicle: true },
] as const;