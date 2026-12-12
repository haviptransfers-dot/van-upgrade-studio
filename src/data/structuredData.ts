import { REVIEW_COUNT, RATING } from "./reviewFacts";

export const SITE_URL = "https://haviptransfers.gr";

export const organization = {
  "@type": ["Organization", "LocalBusiness", "TaxiService"],
  "@id": `${SITE_URL}/#organization`,
  name: "H&A Tours EE",
  url: `${SITE_URL}/`,
  telephone: ["+306949393700", "+302109925244"],
  priceRange: "€€€",
  geo: { "@type": "GeoCoordinates", latitude: 37.9838, longitude: 23.7275 },
  availableLanguage: ["English", "Greek", "German", "Spanish", "French", "Italian", "Hebrew", "Arabic"],
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: "00:00", closes: "23:59",
  },
  email: "info@haviptransfers.gr",
  image: `${SITE_URL}/logo.png`,
  logo: `${SITE_URL}/logo.png`,
  address: { "@type": "PostalAddress", streetAddress: "Afroditis 66", addressLocality: "Elliniko", postalCode: "167 77", addressCountry: "GR" },
  areaServed: [{ "@type": "City", name: "Athens" }, { "@type": "Country", name: "Greece" }],
  aggregateRating: { "@type": "AggregateRating", ratingValue: RATING, bestRating: 5, worstRating: 1, reviewCount: REVIEW_COUNT, ratingCount: REVIEW_COUNT },
  sameAs: ["https://maps.google.com/maps?cid=7557080036042762342", "https://www.youtube.com/@HATOURSATHENS", "https://www.instagram.com/hatoursee/", "https://www.facebook.com/profile.php?id=61590718264708", "https://www.tiktok.com/@hatoursathens"],
};

type ServicePage = {
  path: string;
  name: string;
  type: string;
  areas: string[];
  prices: number[];
  tiered: boolean;
  offerNames?: string[];
  arrangedBy?: string;
};

export const servicePages: ServicePage[] = [
  { path: "/airport-transfer-athens", name: "Athens Airport Private Transfer", type: "Private airport transfer", areas: ["Athens", "Athens International Airport"], prices: [85, 100], tiered: true, offerNames: ["From €85", "€100 for 5–7 passengers"] },
  { path: "/piraeus-port-transfer", name: "Piraeus Port Private Transfer", type: "Private port transfer", areas: ["Athens", "Piraeus"], prices: [55, 100, 85, 85], tiered: false, offerNames: ["Athens ↔ Piraeus Port", "Athens Airport ↔ Piraeus Port", "Athens Airport ↔ Rafina Port: from €85 (€100 for 5–7 passengers)", "Athens ↔ Rafina Port: from €85 (€100 for 5–7 passengers)"], arrangedBy: "H&A Tours EE" },
  { path: "/rafina-port-transfer", name: "Private Rafina Port Transfers", type: "Private port transfer", areas: ["Rafina", "Athens", "Piraeus", "Athens International Airport"], prices: [85], tiered: false, offerNames: ["Transfers to and from Rafina Port: Athens and Athens Airport, from €85 (€100 for 5–7 passengers)."] },
  { path: "/lavrio-port-transfer", name: "Lavrio Port Private Transfer", type: "Private port transfer", areas: ["Athens", "Lavrio", "Piraeus", "Athens International Airport"], prices: [120, 130, 95], tiered: false, offerNames: ["Lavrio Port ↔ Athens: from €120 (€130 for 5–7 passengers)", "Lavrio Port ↔ Piraeus: from €130 (€140 for 5–7 passengers)", "Athens Airport ↔ Lavrio Port: from €95 (€105 for 5–7 passengers)"] },
  { path: "/athens-city-tour", name: "Athens City Private Tour", type: "Private sightseeing tour", areas: ["Athens"], prices: [180], tiered: false },
  { path: "/cape-sounion-tour", name: "Cape Sounion Private Tour", type: "Private sightseeing tour", areas: ["Athens", "Cape Sounion", "Athens Riviera"], prices: [350], tiered: false },
  { path: "/delphi-private-tour", name: "Delphi Private Tour from Athens", type: "Private sightseeing tour", areas: ["Athens", "Delphi", "Arachova"], prices: [500], tiered: false },
  { path: "/meteora-private-tour", name: "Meteora Private Tour from Athens", type: "Private sightseeing tour", areas: ["Athens", "Meteora", "Kalambaka"], prices: [800], tiered: false },
  { path: "/nafplio-private-tour", name: "Nafplio Private Tour from Athens", type: "Private sightseeing tour", areas: ["Athens", "Nafplio", "Corinth Canal"], prices: [500], tiered: false },
];

export function structuredDataForPath(path: string, includeOrganization = true, localizedOfferNames?: string[]) {
  const page = servicePages.find((entry) => entry.path === path);
  if (!page) return path === "/" && includeOrganization ? { "@context": "https://schema.org", "@graph": [organization] } : undefined;
  const url = `${SITE_URL}${page.path}`;
  const places = page.areas.map((name) => ({ "@type": "Place", name }));
  const offers = page.prices.map((price, index) => ({
    "@type": "Offer", price, priceCurrency: "EUR", url,
    name: localizedOfferNames?.[index] ?? page.offerNames?.[index] ?? (page.tiered ? "Base daytime fare" : "Private vehicle — base daytime price"),
    seller: { "@id": organization["@id"] },
  }));
  return {
    "@context": "https://schema.org",
    "@graph": [
      // The displayed Google score is for the business, not a separate rating of every tour.
      ...(includeOrganization ? [organization] : []),
      { "@type": "Service", "@id": `${url}#service`, url, name: page.name, serviceType: page.type, provider: { "@id": organization["@id"] }, areaServed: places, offers },
      { "@type": "TouristTrip", "@id": `${url}#trip`, url, name: page.name, description: `${page.type} in a private Mercedes Vito VIP, arranged by ${page.arrangedBy ?? "H&A Tours EE"}.`, provider: { "@id": organization["@id"] }, itinerary: { "@type": "ItemList", itemListElement: places.map((item, index) => ({ "@type": "ListItem", position: index + 1, item })) }, offers },
    ],
  };
}