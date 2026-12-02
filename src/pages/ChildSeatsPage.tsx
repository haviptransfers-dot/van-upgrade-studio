import SiteFooter from "@/components/SiteFooter";
import { useTranslation } from "react-i18next";
import { Helmet } from "react-helmet-async";
import ChildSeats from "@/components/ChildSeats";
import PageHead from "@/components/PageHead";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import Link from "@/components/LocalizedLink";

type ChildSeatsPageCopy = {
  lead: string; intro: string; safeTitle: string; safe: string; comfortTitle: string; comfort: string;
  howTitle: string; steps: string[]; stepsNote: string; faqTitle: string; closing: string;
  faq: { q: string; a: string }[];
};

export default function ChildSeatsPage() {
  const { t } = useTranslation();
  const copy = t("childSeatsPage", { returnObjects: true }) as ChildSeatsPageCopy;
  // FAQPage JSON-LD is built from the same visible questions so the text cannot drift.
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: copy.faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
  };
  return <div className="min-h-screen bg-background">
    <PageHead title={`${t("seoContent.childTitle")} | H&A`} description={t("seoContent.childDescription")} />
    <Helmet><script type="application/ld+json">{JSON.stringify(faqSchema)}</script></Helmet>
    <header className="px-4 py-4 border-b border-border"><div className="container mx-auto flex flex-wrap gap-4 items-center justify-between"><Link to="/" className="text-primary">H&A TOURS</Link><LanguageSwitcher /></div></header>
    <h1 className="font-display text-3xl md:text-5xl text-center px-4 pt-12">{t("seoContent.childTitle")}</h1>
    <p className="text-center px-4 pt-4 text-foreground/80 md:text-lg">{copy.lead}</p>
    <ChildSeats />
    <section className="container mx-auto max-w-3xl px-4 py-12 md:py-16 space-y-8 text-foreground/80 leading-relaxed">
      <p>{copy.intro}</p>
      <div><h2 className="font-display text-2xl md:text-3xl text-foreground mb-3">{copy.safeTitle}</h2><p>{copy.safe}</p></div>
      <div><h2 className="font-display text-2xl md:text-3xl text-foreground mb-3">{copy.comfortTitle}</h2><p>{copy.comfort}</p></div>
      <div>
        <h2 className="font-display text-2xl md:text-3xl text-foreground mb-3">{copy.howTitle}</h2>
        <ol className="list-decimal ps-6 space-y-2">{copy.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <p className="mt-3">{copy.stepsNote}</p>
      </div>
      <div>
        <h2 className="font-display text-2xl md:text-3xl text-foreground mb-4">{copy.faqTitle}</h2>
        <div className="space-y-5">{copy.faq.map((item) => <div key={item.q}><h3 className="font-semibold text-foreground mb-1">{item.q}</h3><p>{item.a}</p></div>)}</div>
      </div>
      <p className="font-display text-xl text-primary text-center">{copy.closing}</p>
    </section>
    <SiteFooter />
  </div>;
}
