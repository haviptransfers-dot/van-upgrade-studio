import { useEffect, useState } from "react";
import { CONSENT_EVENT, getConsent } from "@/lib/cookieConsent";

// Floating Iris stays visible over the booking form and price list (owner request); only the keyboard and cookie banner hide it.
export function useMobileFloatingState() {
  const [mobile, setMobile] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [cookieVisible, setCookieVisible] = useState(() => getConsent() === null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setMobile(media.matches);
    media.addEventListener("change", update);
    const consent = () => setCookieVisible(getConsent() === null);
    window.addEventListener(CONSENT_EVENT, consent);
    return () => { media.removeEventListener("change", update); window.removeEventListener(CONSENT_EVENT, consent); };
  }, []);
  useEffect(() => {
    if (!mobile) { setKeyboardOpen(false); return; }
    const viewport = window.visualViewport;
    let fullHeight = window.innerHeight;
    let width = window.innerWidth;
    const keyboard = () => {
      if (width !== window.innerWidth) { width = window.innerWidth; fullHeight = window.innerHeight; }
      fullHeight = Math.max(fullHeight, window.innerHeight);
      setKeyboardOpen(Boolean(viewport && viewport.scale === 1 && fullHeight - viewport.height > 120));
    };
    keyboard();
    viewport?.addEventListener("resize", keyboard);
    window.addEventListener("resize", keyboard);
    return () => { viewport?.removeEventListener("resize", keyboard); window.removeEventListener("resize", keyboard); };
  }, [mobile]);
  return { mobile, cookieVisible, compact: mobile && (keyboardOpen || cookieVisible) };
}
