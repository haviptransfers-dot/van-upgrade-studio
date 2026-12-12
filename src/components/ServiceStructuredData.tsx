import { Helmet } from "react-helmet-async";
import { structuredDataForPath } from "@/data/structuredData";
import { useTranslation } from "react-i18next";
import { pageUrl } from "@/lib/languagePaths";

type SchemaNode = Record<string, unknown>;

export default function ServiceStructuredData({ path }: { path: string }) {
  const { t, i18n } = useTranslation();
  // The static HTML owns the single business entity throughout client navigation.
  const schema = structuredDataForPath(path, false, path === "/airport-transfer-athens" ? t("airportPage.fareNames", { returnObjects: true }) as string[] : undefined);
  if (!schema) return null;
  let graph = schema["@graph"] as unknown as SchemaNode[];
  if (path === "/rafina-port-transfer") {
    const url = pageUrl(path, i18n.language);
    const name = t("seoContent.rafinaH1");
    const description = t("seoContent.rafinaIntro");
    const offerName = t("seoContent.rafinaSections.0.paragraphs.0");
    graph = graph.map((node) => ({
      ...node,
      "@id": `${url}#${node["@type"] === "Service" ? "service" : "trip"}`,
      url,
      name,
      description,
      offers: Array.isArray(node.offers) ? (node.offers as SchemaNode[]).map((offer) => ({ ...offer, url, name: offerName })) : node.offers,
    }));
  }
  return <Helmet><script id="service-structured-data" type="application/ld+json">{JSON.stringify({ "@context": schema["@context"], "@graph": graph })}</script></Helmet>;
}