import { Helmet } from "react-helmet-async";
import { structuredDataForPath } from "@/data/structuredData";
import { useTranslation } from "react-i18next";

export default function ServiceStructuredData({ path }: { path: string }) {
  const { t } = useTranslation();
  // The static HTML owns the single business entity throughout client navigation.
  const schema = structuredDataForPath(path, false, path === "/airport-transfer-athens" ? t("airportPage.fareNames", { returnObjects: true }) as string[] : undefined);
  if (!schema) return null;
  return <Helmet><script id="service-structured-data" type="application/ld+json">{JSON.stringify(schema)}</script></Helmet>;
}