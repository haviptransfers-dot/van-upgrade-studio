import { useEffect, useState } from "react";
import { CONSENT_EVENT, getConsent } from "@/lib/cookieConsent";

// Observe only the booking form (not the Prices & Routes list below it) without loading modules or polling scroll.
export function useMobileFloatingState() {
  const [mobile, setMobile] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches);
  const [bookingVisible, setBookingVisible] = useState(false);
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
    if (!mobile) { setBookingVisible(false); setKeyboardOpen(false); return; }
    const visible = new Set<Element>();
    const observed = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.isIntersecting && entry.intersectionRatio > 0 ? visible.add(entry.target) : visible.delete(entry.target));
      setBookingVisible(visible.size > 0);
    });
    const discover = () => {
      observed.forEach(el => { if (!el.isConnected) { observer.unobserve(el); observed.delete(el); visible.delete(el); } });
      document.querySelectorAll('form[name="booking"]:not([hidden])').forEach(el => {
        if (!observed.has(el)) { observed.add(el); observer.observe(el); }
      });
      setBookingVisible(visible.size > 0);
    };
    discover();
    const mutations = new MutationObserver(discover);
    mutations.observe(document.body, { childList: true, subtree: true });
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
    return () => { observer.disconnect(); mutations.disconnect(); viewport?.removeEventListener("resize", keyboard); window.removeEventListener("resize", keyboard); };
  }, [mobile]);
  return { mobile, cookieVisible, compact: mobile && (bookingVisible || keyboardOpen || cookieVisible) };
}
