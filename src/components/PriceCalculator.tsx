import { MAX_PASSENGERS } from "@/lib/languagePaths";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { MessageCircle, Minus, Plus, Moon, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculatorEmailUrl, isNightPickup } from "@/lib/calculatorBooking";

type ServiceKey =
  | "airport_to_athens"
  | "athens_to_airport"
  | "port_to_athens"
  | "athens_to_port"
  | "airport_to_port"
  | "port_to_airport"
  | "sounio"
  | "athens_sights"
  | "nafplio"
  | "meteora"
  | "delphi";

const fixedPrices: Partial<Record<ServiceKey, number>> = {
  sounio: 350,
  athens_sights: 180,
  port_to_athens: 55,
  athens_to_port: 55,
  nafplio: 500,
  meteora: 800,
  delphi: 500,
};

// Passenger-tier pricing: price depends on head count (up to 4 vs 5+).
const tieredPrices: Partial<Record<ServiceKey, { upTo4: number; fiveToSeven: number }>> = {
  airport_to_athens: { upTo4: 85, fiveToSeven: 100 },
  athens_to_airport: { upTo4: 85, fiveToSeven: 100 },
  airport_to_port: { upTo4: 100, fiveToSeven: 110 },
  port_to_airport: { upTo4: 100, fiveToSeven: 110 },
};

// The airport page omits the child-seat chip (its owner brief bans child-seat mentions there); the chip is always last.
const PriceCalculator = ({ hideChildSeats = false }: { hideChildSeats?: boolean }) => {
  const { t } = useTranslation();
  const [service, setService] = useState<ServiceKey>("airport_to_athens");
  const [pax, setPax] = useState(2);
  const [night, setNight] = useState(false);
  const [pickupTime, setPickupTime] = useState("");
  const onTime = (v: string) => { setPickupTime(v); setNight(isNightPickup(v)); };

  const services: { key: ServiceKey; label: string }[] = [
    { key: "airport_to_athens", label: `✈ → 🏛 ${t("calc.services.airport_to_athens")}` },
    { key: "athens_to_airport", label: `🏛 → ✈ ${t("calc.services.athens_to_airport")}` },
    { key: "port_to_athens", label: `⚓ → 🏛 ${t("calc.services.port_to_athens")}` },
    { key: "athens_to_port", label: `🏛 → ⚓ ${t("calc.services.athens_to_port")}` },
    { key: "airport_to_port", label: `✈ → ⚓ ${t("calc.services.airport_to_port")}` },
    { key: "port_to_airport", label: `⚓ → ✈ ${t("calc.services.port_to_airport", { defaultValue: "Piraeus to Airport" })}` },
    { key: "sounio", label: `🏛 ${t("calc.services.sounio")}` },
    { key: "athens_sights", label: `🗺 ${t("calc.services.athens_sights")}` },
    { key: "nafplio", label: `🏖 ${t("calc.services.nafplio", { defaultValue: "Nafplio Tour" })}` },
    { key: "meteora", label: `⛰ ${t("calc.services.meteora", { defaultValue: "Meteora Tour" })}` },
    { key: "delphi", label: `🏛 ${t("calc.services.delphi", { defaultValue: "Delphi Tour" })}` },
  ];

  const isTour = ["sounio", "athens_sights", "nafplio", "meteora", "delphi"].includes(service);
  const isFixed = fixedPrices[service] !== undefined;

  const { base, nightExtra, total } = useMemo(() => {
    let baseVal = 0;
    if (isFixed) {
      baseVal = fixedPrices[service] ?? 0;
    } else {
      const tier = tieredPrices[service];
      baseVal = tier ? (pax <= 4 ? tier.upTo4 : tier.fiveToSeven) : 0;
    }
    const nExtra = night ? 20 : 0;
    return { base: baseVal, nightExtra: nExtra, total: baseVal + nExtra };
  }, [service, pax, night, isFixed]);

  const whatsappMsg = encodeURIComponent(
    `Hi! I'd like to book: ${t(`calc.services.${service}`)} · ${pax} pax${pickupTime ? ` · ${pickupTime}` : ""}${night ? " · Night" : ""} · €${total}${isTour ? ` ${t("calc.perVehicle")}` : ""}`
  );
  const whatsappUrl = `https://wa.me/306949393700?text=${whatsappMsg}`;
  const emailUrl = calculatorEmailUrl(
    { service: t(`calc.services.${service}`), passengers: pax, night, total, time: pickupTime },
    t("calc.email", { returnObjects: true }) as Parameters<typeof calculatorEmailUrl>[1],
  );

  return (
    <section id="calculator" className="py-8 md:py-10 px-4 bg-card">
      <div className="container mx-auto max-w-xl lg:max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-5 md:mb-6"
        >
          <p className="text-primary uppercase tracking-[0.2em] text-xs md:text-sm mb-3">{t("calc.eyebrow")}</p>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold">
            {t("calc.title1")} <span className="text-primary">{t("calc.title2")}</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.2fr)] items-start gap-1.5 sm:gap-2 md:gap-3">
        {/* Service */}
        <div className="min-w-0 bg-background border border-border rounded-md p-1.5 sm:p-3 md:p-4">
          <label className="block text-[7px] sm:text-[10px] tracking-normal sm:tracking-[0.2em] uppercase text-primary mb-2 sm:mb-3 [overflow-wrap:anywhere]">
            {t("calc.selectService")}
          </label>
          <div className="grid grid-cols-2 gap-1 sm:gap-2">
            {services.map((s) => (
              <button
                key={s.key}
                onClick={() => setService(s.key)}
                className={`min-w-0 text-[7px] sm:text-[10px] md:text-[11px] leading-tight max-sm:whitespace-normal max-sm:[overflow-wrap:anywhere] uppercase px-1 py-1.5 sm:px-2 sm:py-2 rounded-sm border transition-all ${
                  service === s.key
                    ? "bg-primary text-primary-foreground border-primary font-semibold"
                    : "border-border text-muted-foreground hover:border-primary hover:text-primary"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="min-w-0 grid grid-cols-[minmax(0,1fr)] gap-1.5 sm:gap-2 md:gap-3">
        {/* Pick-up time */}
        <div className="bg-background border border-border rounded-md p-1.5 sm:p-3 md:p-4">
          <label htmlFor="calc-pickup-time" className="block text-[7px] sm:text-[10px] tracking-normal sm:tracking-[0.2em] uppercase text-primary mb-2 sm:mb-3 [overflow-wrap:anywhere]">
            {t("calc.pickupTime")}
          </label>
          <input
            id="calc-pickup-time"
            type="time"
            value={pickupTime}
            onChange={(e) => onTime(e.target.value)}
            className="w-full min-w-0 bg-background border border-border rounded-sm px-1 py-1.5 text-xs sm:px-3 sm:py-2 sm:text-base text-foreground"
          />
        </div>

        {/* Passengers */}
        {!isFixed && (
          <div className="bg-background border border-border rounded-md p-1.5 sm:p-3 md:p-4">
            <label className="block text-[7px] sm:text-[10px] tracking-normal sm:tracking-[0.2em] uppercase text-primary mb-2 sm:mb-3 [overflow-wrap:anywhere]">
              {t("calc.passengers")}
            </label>
            <div className="flex items-center justify-center gap-0.5 sm:gap-2 md:gap-3">
              <button
                onClick={() => setPax((p) => Math.max(1, p - 1))}
                aria-label={t("seoUi.uiTranslations.Decrease passengers")}
                className="w-6 h-6 sm:w-9 sm:h-9 md:w-10 md:h-10 shrink-0 border border-border text-primary rounded-sm hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center"
              >
                <Minus className="w-4 h-4" />
              </button>
              <div className="font-display text-lg sm:text-2xl md:text-3xl min-w-[0.75rem] sm:min-w-[2rem] md:min-w-[3rem] text-center">{pax}</div>
              <button
                onClick={() => setPax((p) => Math.min(MAX_PASSENGERS, p + 1))}
                aria-label={t("seoUi.uiTranslations.Increase passengers")}
                className="w-6 h-6 sm:w-9 sm:h-9 md:w-10 md:h-10 shrink-0 border border-border text-primary rounded-sm hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[7px] sm:text-[9px] md:text-[10px] tracking-[0.05em] sm:tracking-[0.15em] uppercase text-muted-foreground text-center mt-2 [overflow-wrap:anywhere]">
              {t("calc.maxPax")}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-border">
              <span className="min-w-0 w-full text-[7px] sm:text-sm leading-tight text-foreground flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-2 text-center sm:text-left [overflow-wrap:anywhere]">
                <Moon className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" /> {t("calc.nightRate")}
              </span>
              <button
                onClick={() => setNight((n) => !n)}
                className={`relative self-center w-7 h-4 sm:w-12 sm:h-6 shrink-0 rounded-full transition-colors ${night ? "bg-primary" : "bg-muted"}`}
                role="switch"
                aria-checked={night}
                aria-label={t("calc.nightRate")}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-3 h-3 sm:w-5 sm:h-5 rounded-full transition-transform ${
                    night ? "translate-x-3 sm:translate-x-6 bg-background" : "bg-foreground/60"
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        {isFixed && (
          <div className="bg-background border border-border rounded-md p-1.5 sm:p-3 md:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3">
            <span className="min-w-0 w-full text-[7px] sm:text-sm leading-tight text-foreground flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-2 text-center sm:text-left [overflow-wrap:anywhere]">
              <Moon className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" /> {t("calc.nightRate")}
            </span>
            <button
              onClick={() => setNight((n) => !n)}
              className={`relative self-center w-7 h-4 sm:w-12 sm:h-6 shrink-0 rounded-full transition-colors ${night ? "bg-primary" : "bg-muted"}`}
              role="switch"
              aria-checked={night}
              aria-label={t("calc.nightRate")}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full transition-transform ${
                  night ? "translate-x-6 bg-background" : "bg-foreground/60"
                }`}
              />
            </button>
          </div>
        )}

        </div>

        {/* Result */}
        <div className="min-w-0 rounded-md p-1.5 sm:p-3 md:p-4 text-center border border-primary bg-gradient-to-br from-primary/10 to-background">
          <div className="font-display text-2xl sm:text-4xl md:text-5xl text-primary leading-none mb-1">€{total}</div>
          {night && <p className="text-[8px] sm:text-sm text-foreground mt-2 mb-2">{t("calc.nightIncluded")}</p>}
          <p className="text-[7px] sm:text-[9px] md:text-[10px] tracking-[0.05em] sm:tracking-[0.15em] uppercase text-muted-foreground mb-2 sm:mb-3 [overflow-wrap:anywhere]">
            {t("calc.fixedPrice")}
            {night && ` · ${t("calc.base")} €${base} + ${t("calc.nightSurcharge")} €${nightExtra}`}
            {isTour && ` · ${t("calc.perVehicle")}`}
          </p>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button className="w-full min-w-0 h-auto min-h-8 sm:min-h-10 px-1 sm:px-4 gap-1 sm:gap-2 bg-primary text-primary-foreground hover:bg-primary/80 uppercase text-[7px] sm:text-[11px] leading-tight font-bold py-1.5 sm:py-2 whitespace-normal [overflow-wrap:anywhere]">
              <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
              <span className="min-w-0 [overflow-wrap:anywhere] sm:contents">{t("calc.bookWhatsapp")}</span>
            </Button>
          </a>
          <Button asChild variant="outline" className="w-full min-w-0 h-auto min-h-8 sm:min-h-10 mt-2 px-1 sm:px-4 gap-1 sm:gap-2 py-1.5 sm:py-2 text-[7px] sm:text-sm leading-tight whitespace-normal [overflow-wrap:anywhere] border-foreground/20 text-foreground hover:bg-foreground/10">
            <a href={emailUrl}><Mail className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" /><span className="min-w-0 [overflow-wrap:anywhere] sm:contents">{t("calc.bookEmail")}</span></a>
          </Button>
          <div className="flex flex-wrap justify-center items-center gap-x-1 sm:gap-x-4 gap-y-1 sm:gap-y-2 mt-2 sm:mt-4">
            {(t("calc.includes", { returnObjects: true }) as string[]).slice(0, hideChildSeats ? -1 : undefined).map((item) => (
              <span key={item} className="max-sm:min-w-0 max-sm:[overflow-wrap:anywhere] text-[7px] sm:text-[9px] tracking-[0.05em] sm:tracking-[0.15em] uppercase text-muted-foreground">
                <span className="text-primary">✓</span> {item}
              </span>
            ))}
            <a
              href={`https://wa.me/306949393700?text=${encodeURIComponent(t("calc.askOtherMsg"))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="max-sm:min-w-0 max-sm:[overflow-wrap:anywhere] text-[7px] sm:text-[9px] tracking-[0.05em] sm:tracking-[0.15em] uppercase text-primary hover:text-primary/80 underline underline-offset-2"
            >
              ✉ {t("calc.askOther")}
            </a>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
};

export default PriceCalculator;
