import { useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { languageFromPath, linkPath } from "@/lib/languagePaths";
import { notFoundCopy } from "@/lib/notFoundDocument";

export default function NotFound() {
  const { pathname } = useLocation();
  const language = languageFromPath(pathname);
  const copy = notFoundCopy[language];
  return <main className="min-h-screen bg-background px-6 py-24 text-center">
    <Helmet>
      <title>404 – {copy.title} | H&A Tours ΕΕ</title>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
    <h1 className="font-display text-3xl text-primary mb-4">404 – {copy.title}</h1>
    <p className="text-muted-foreground mb-6">{copy.text}</p>
    <a href={linkPath("/", language)} className="text-primary underline underline-offset-4">{copy.home}</a>
  </main>;
}