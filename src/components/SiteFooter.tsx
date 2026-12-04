import { useTranslation } from "react-i18next";
import Link from "@/components/LocalizedLink";
import OptimizedImage from "@/components/OptimizedImage";
import logoImg from "@/assets/logo.webp";
import { VIP_TOURS_PATH, vipToursLabel } from "@/lib/vipToursLink";

/** Shared site footer used by the homepage and the airport transfer page. */
export default function SiteFooter() {
  const { t, i18n } = useTranslation();
  return (
    <footer className="border-t border-border py-8 px-4">
      <div className="container mx-auto max-w-6xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <OptimizedImage src={logoImg} alt="H&A Tours ΕΕ" className="h-8 w-8 object-contain" width={32} height={32} sizes="32px" loading="lazy" />
          <span className="font-display text-sm font-bold text-primary">H&A Tours ΕΕ</span>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-3 md:gap-6">
          <Link to={VIP_TOURS_PATH} className="text-xs text-muted-foreground hover:text-primary transition-colors">
            {vipToursLabel(i18n.language)}
          </Link>
          <Link to="/privacy-policy" className="text-xs text-muted-foreground hover:text-primary transition-colors">
            {t("footer.privacy")}
          </Link>
        </div>
        <p className="text-muted-foreground text-xs">© {new Date().getFullYear()} H&A Tours ΕΕ. {t("footer.rights")}</p>
      </div>
    </footer>
  );
}
