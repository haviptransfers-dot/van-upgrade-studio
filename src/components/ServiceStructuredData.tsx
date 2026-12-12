import { Helmet } from "react-helmet-async";
import { structuredDataForPath } from "@/data/structuredData";
import { useTranslation } from "react-i18next";
import { pageUrl } from "@/lib/languagePaths";

export default function ServiceStructuredData({ path }: { path: string }) {
  const { t, i18n } = useTranslation();
  // The static HTML owns the single business entity throughout client navigation.
  const schema = structuredDataForPath(path, false, path === "/airport-transfer-athens" ? t("airportPage.fareNames", { returnObjects: true }) as string[] : undefined);
  if (!schema) return null;
  if (path === "/rafina-port-transfer") {
    const url = pageUrl(path, i18n.language);
    schema["@graph"] = schema["@graph"].map((node) => ({
      ...node,
      "@id": `${url}#${node["@type"] === "Service" ? "service" : "trip"}`,
      url,
      name: t("seoContent.rafinaH1"),
      description: t("seoContent.rafinaIntro"),
      offers: node.offers.map((offer) => ({ ...offer, url, name: t("seoContent.rafinaSections.0.paragraphs.0") })),
    }));
  }
  return <Helmet><script id="service-structured-data" type="application/ld+json">{JSON.stringify(schema)}</script></Helmet>;
}