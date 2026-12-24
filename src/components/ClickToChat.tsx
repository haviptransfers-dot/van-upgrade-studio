import { useTranslation } from "react-i18next";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import irisAvatar from "@/assets/iris-face.webp.asset.json";
import { Button } from "@/components/ui/button";
import { CONSENT_EVENT, getConsent } from "@/lib/cookieConsent";
import { hostedImageUrl } from "@/lib/mediaUrl";
import { useAfterFirstPaint } from "@/hooks/use-after-first-paint";
import { useMobileFloatingState } from "@/hooks/use-mobile-floating-state";
import { basePath } from "@/lib/languagePaths";
import { useIrisFollow } from "@/hooks/use-iris-follow";

const ChatBot = lazy(() => import("./ChatBot"));
const teaserWasShown = () => {
  try { return window.sessionStorage.getItem("irisTeaser") === "1"; } catch { return false; }
};

// The launcher is delayed like WhatsApp; only a click or explicit homepage URL loads chat.
export default function ClickToChat() {
  const { t } = useTranslation();
  const painted = useAfterFirstPaint(true);
  const { mobile, compact } = useMobileFloatingState();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Phones show the Iris circle as soon as the page opens; larger screens keep the delayed reveal.
  const ready = painted || (mounted && mobile);
  const anchor = useRef<HTMLSpanElement>(null);
  const { following, byTitle } = useIrisFollow(mobile, ready, anchor);
  const [chatOpen, setChatOpen] = useState(false);
  const [openRequest, setOpenRequest] = useState(0);
  const [activated, setActivated] = useState(() =>
    !mobile && typeof window !== "undefined" && basePath(window.location.pathname) === "/" &&
    new URLSearchParams(window.location.search).get("chat") === "iris"
  );

  const [bannerVisible, setBannerVisible] = useState(() => getConsent() === null);
  const [teaserReady, setTeaserReady] = useState(false);
  const [teaserDismissed, setTeaserDismissed] = useState(teaserWasShown);

  useEffect(() => {
    const onConsent = () => setBannerVisible(getConsent() === null);
    window.addEventListener(CONSENT_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_EVENT, onConsent);
  }, []);

  useEffect(() => {
    if (!ready || mobile) return;
    const timer = window.setTimeout(() => setTeaserReady(true), 4000);
    return () => window.clearTimeout(timer);
  }, [ready, mobile]);

  const showTeaser = !mobile && ready && !activated && teaserReady && !bannerVisible && !teaserDismissed;
  useEffect(() => {
    if (!showTeaser) return;
    try { window.sessionStorage.setItem("irisTeaser", "1"); } catch { /* storage may be unavailable */ }
    const timer = window.setTimeout(() => setTeaserDismissed(true), 12000);
    return () => window.clearTimeout(timer);
  }, [showTeaser]);

  if (!ready && !activated) return null;
  const dismissTeaser = () => {
    try { window.sessionStorage.setItem("irisTeaser", "1"); } catch { /* storage may be unavailable */ }
    setTeaserDismissed(true);
  };

  const launcher = <Button data-testid="iris-launcher" data-compact={compact} data-following={mobile && following} aria-hidden={mobile && (chatOpen || (following ? compact : !byTitle))} tabIndex={mobile && (chatOpen || (following ? compact : !byTitle)) ? -1 : 0} onClick={() => { setChatOpen(true); setActivated(true); setOpenRequest(request => request + 1); }} className={`iris-launcher ${mobile && following ? "iris-following" : ""} fixed bottom-[calc(1.5rem+var(--cookie-offset,0px))] left-4 sm:left-auto sm:bottom-[calc(6rem+var(--cookie-offset,0px))] sm:right-6 z-50 gap-2 shadow-lg`} aria-label={t("seoUi.uiTranslations.Chat with us")}><img src={hostedImageUrl(irisAvatar.url)} alt="" width={160} height={160} loading="lazy" decoding="async" className="h-8 w-8 rounded-full object-cover" /><span className="iris-launcher-label">Iris · {t("seoUi.uiTranslations.Chat with us")}</span></Button>;
  // Only the title circle belongs to the hero. Fixed controls must escape its stacking context.
  const atTitle = mobile && !following;
  return <>
    <span ref={anchor} className="iris-scroll-anchor" aria-hidden="true" />
    {atTitle && (!activated || mobile) && launcher}
    {createPortal(<>
    <div
      aria-hidden={!showTeaser}
      className={`iris-teaser fixed left-[4.75rem] bottom-[calc(7.5rem+var(--cookie-offset,0px))] sm:left-auto sm:right-6 sm:bottom-[calc(10rem+var(--cookie-offset,0px))] z-50 w-max max-w-[200px] rounded-lg border border-primary/40 bg-card p-3 pe-8 text-xs leading-snug text-foreground shadow-xl transition-opacity duration-300 motion-reduce:transition-none after:absolute after:-bottom-1 after:left-5 after:h-3 after:w-3 after:rotate-45 after:border-b after:border-r after:border-primary/40 after:bg-card sm:after:left-auto sm:after:right-8 ${showTeaser ? "opacity-100" : "pointer-events-none opacity-0"}`}
    >
      {t("chat.teaser")}
      <button type="button" onClick={dismissTeaser} aria-label={t("chat.teaserClose")} tabIndex={showTeaser ? 0 : -1} className="absolute -top-1 -end-1 flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-primary">
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
    {activated && <span className="iris-chat-host"><Suspense fallback={<div role="status" className="iris-launcher iris-loading fixed bottom-[calc(1.5rem+var(--cookie-offset,0px))] left-4 sm:left-auto sm:bottom-[calc(6rem+var(--cookie-offset,0px))] sm:right-6 z-50 bg-card text-foreground border border-primary rounded-lg p-3">{t("seoUi.uiTranslations.Loading chat…")}</div>}><ChatBot initiallyOpen compactLauncher={compact} openRequest={openRequest} onOpenChange={setChatOpen} /></Suspense></span>}
    {!atTitle && (!activated || mobile) && launcher}
    </>, document.body)}
  </>;
}
