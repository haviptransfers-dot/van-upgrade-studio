import { useTranslation } from "react-i18next";
import { lazy, Suspense, useEffect, useState } from "react";
import irisAvatar from "@/assets/iris-face.webp.asset.json";
import { Button } from "@/components/ui/button";
import { CONSENT_EVENT, getConsent } from "@/lib/cookieConsent";
import { hostedImageUrl } from "@/lib/mediaUrl";

const ChatBot = lazy(() => import("./ChatBot"));

// The chat sends messages to an AI provider, so it stays unloaded until the
// visitor has made a cookie consent choice — and only loads on click.
export default function ClickToChat() {
  const { t } = useTranslation();
  const [activated, setActivated] = useState(false);
  const [consented, setConsented] = useState(() => getConsent() !== null);

  useEffect(() => {
    const onConsent = () => setConsented(getConsent() !== null);
    window.addEventListener(CONSENT_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_EVENT, onConsent);
  }, []);

  if (!consented) return null;
  if (activated) return <Suspense fallback={<div role="status" className="fixed bottom-6 left-4 z-50 bg-card text-foreground border border-primary rounded-lg p-3">{t("seoUi.uiTranslations.Loading chat…")}</div>}><ChatBot initiallyOpen /></Suspense>;
  return <Button onClick={() => setActivated(true)} className="fixed bottom-6 left-4 sm:left-auto sm:bottom-24 sm:right-6 z-50 gap-2 shadow-lg" aria-label={t("seoUi.uiTranslations.Chat with us")}><img src={hostedImageUrl(irisAvatar.url)} alt="" width={160} height={160} loading="lazy" decoding="async" className="h-8 w-8 rounded-full object-cover" />Iris · {t("seoUi.uiTranslations.Chat with us")}</Button>;
}
