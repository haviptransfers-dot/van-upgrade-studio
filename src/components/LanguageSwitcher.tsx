import flags from "@/assets/flagManifest.json";
import { hostedImageUrl } from "@/lib/heroDelivery";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useLocation } from "react-router-dom";
import { linkPath } from "@/lib/languagePaths";

const langs = [
  { code: "el", label: "GR", country: "gr", name: "Ελληνικά" },
  { code: "en", label: "EN", country: "gb", name: "English" },
  { code: "de", label: "DE", country: "de", name: "Deutsch" },
  { code: "es", label: "ES", country: "es", name: "Español" },
  { code: "fr", label: "FR", country: "fr", name: "Français" },
  { code: "it", label: "IT", country: "it", name: "Italiano" },
  { code: "he", label: "HE", country: "il", name: "עברית" },
  { code: "ar", label: "AR", country: "ae", name: "العربية" },
];

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();
  const location = useLocation();
  const current = i18n.language?.split("-")[0] || "en";

  return (
    <div className="flex items-center gap-0.5 md:gap-1 text-xs font-medium">
      {langs.map((l, i) => (
        <div key={l.country} className="flex items-center gap-0.5 md:gap-1">
          <a
            href={linkPath(`${location.pathname}${location.search}${location.hash}`, l.code)}
            hrefLang={l.code}
            className={cn(
              "transition-colors px-0.5 md:px-1 inline-flex items-center gap-1 md:gap-1.5",
              current === l.code ? "text-primary" : "text-foreground/50 hover:text-foreground"
            )}
            aria-label={`Switch language to ${l.label}`}
          >
            <img
              src={hostedImageUrl(flags[`${l.country}.png` as keyof typeof flags].variants[0].url)}
              sizes="20px"
              width={20}
              height={15}
              alt=""
              loading="lazy"
              decoding="async"
              className="inline-block rounded-sm w-3.5 h-2.5 md:w-5 md:h-[15px]"
            />
            <span className="hidden md:inline">{l.label}</span>
          </a>
          {i < langs.length - 1 && <span className="hidden md:inline text-foreground/20">|</span>}
        </div>
      ))}
    </div>
  );
};

const flagSrc = (country: string) => hostedImageUrl(flags[`${country}.png` as keyof typeof flags].variants[0].url);

/** Phone header: always-visible flag + code pill that opens the full language list. */
export const MobileLanguageMenu = ({ className }: { className?: string }) => {
  const { i18n } = useTranslation();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = langs.find((l) => l.code === (i18n.language?.split("-")[0] || "en")) ?? langs[1];

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-language-list"
        aria-label={`Language: ${current.name}`}
        className="inline-flex h-11 items-center gap-1.5 rounded-full border border-primary/30 px-3 text-xs font-medium text-primary"
      >
        <img src={flagSrc(current.country)} width={20} height={15} alt="" decoding="async" className="inline-block h-[15px] w-5 rounded-sm" />
        <span>{current.label}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <ul id="mobile-language-list" className="absolute right-0 top-full z-50 mt-2 min-w-[11rem] rounded-md border border-primary/30 bg-header py-1 shadow-lg">
          {langs.map((l) => (
            <li key={l.code}>
              <a
                href={linkPath(`${location.pathname}${location.search}${location.hash}`, l.code)}
                hrefLang={l.code}
                lang={l.code}
                aria-current={l.code === current.code ? "true" : undefined}
                className={cn("flex min-h-[44px] items-center gap-3 px-4 text-sm", l.code === current.code ? "text-primary" : "text-foreground/80 hover:text-primary")}
              >
                <img src={flagSrc(l.country)} width={20} height={15} alt="" loading="lazy" decoding="async" className="inline-block h-[15px] w-5 rounded-sm" />
                {l.name}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LanguageSwitcher;
