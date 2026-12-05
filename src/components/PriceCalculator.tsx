import CancellationPolicy from "@/components/CancellationPolicy";
import { bookingPolicy } from "@/data/bookingPolicy";
import { MAX_PASSENGERS } from "@/lib/languagePaths";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { MessageCircle, Minus, Plus, Moon, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculatorEmailUrl, isNightPickup } from "@/lib/calculatorBooking";
import { linkPath } from "@/lib/languagePaths";
import { homepageFares, calculatorFixedPrices, calculatorTieredPrices, NIGHT_SURCHARGE } from "@/data/homepageFares";
import { VIP_TOURS_PATH } from "@/lib/vipToursLink";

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

const fixedPrices: Partial<Record<ServiceKey, number>> = calculatorFixedPrices;
// Passenger-tier pricing: price depends on head count (up to 4 vs 5+).
const tieredPrices: Partial<Record<ServiceKey, { upTo4: number; fiveToSeven: number }>> = calculatorTieredPrices;

// The form is laid out once at this width (the desktop proportions) and scaled down to fit narrower
// screens, so every screen keeps the same side-by-side arrangement instead of stacking.
const FORM_DESIGN_WIDTH = 900;
// Narrow screens: services + time/pax side by side, price below both.
const COMPACT_DESIGN_WIDTH = 470;

// useLayoutEffect warns during server rendering; the static pages render this component too.
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

// The airport page omits the child-seat chip (its owner brief bans child-seat mentions there); the chip is always last.
const PriceCalculator = ({ hideChildSeats = false, initialService = "airport_to_athens", home = false }: { hideChildSeats?: boolean; initialService?: ServiceKey; home?: boolean }) => {
  const { t, i18n } = useTranslation();
  const [service, setService] = useState<ServiceKey>(initialService);
  const [pax, setPax] = useState(2);
  const [night, setNight] = useState(false);
  const [pickupTime, setPickupTime] = useState("");
  const onTime = (v: string) => { setPickupTime(v); setNight(isNightPickup(v)); };

  const hostRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [compact, setCompact] = useState(false);

  useIsomorphicLayoutEffect(() => {
    const host = hostRef.current;
    if (!host || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const width = host.clientWidth;
      if (width <= 0) return;
      const isCompact = width < FORM_DESIGN_WIDTH;
      setCompact(isCompact);
      const next = Math.min(1, width / (isCompact ? COMPACT_DESIGN_WIDTH : FORM_DESIGN_WIDTH));
      setZoom((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const scaled = zoom < 0.999;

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
    const nExtra = night ? NIGHT_SURCHARGE : 0;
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
    <section id="calculator" className="py-8 md:py-10 px-2 md:px-4 bg-card">
      <div className="container px-0 md:px-8 mx-auto max-w-xl lg:max-w-6xl">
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

        <div ref={hostRef} className="w-full overflow-hidden">
          <div
            className="mx-auto"
            style={scaled ? { zoom: String(zoom), width: compact ? COMPACT_DESIGN_WIDTH : FORM_DESIGN_WIDTH } : undefined}
          >
            <div className={`grid ${compact ? "grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" : "grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.2fr)]"} items-start gap-3`}>
            {/* Service */}
            <div className="min-w-0 bg-background border border-border rounded-md p-4">
              <label className="block text-[10px] tracking-[0.2em] uppercase text-primary mb-3">
                {t("calc.selectService")}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {services.map((s) => (
                  <button
                    key={s.key}
                    onClick={() => setService(s.key)}
                    className={`min-w-0 text-[11px] leading-tight uppercase px-2 py-2 rounded-sm border transition-all ${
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

            <div className="min-w-0 grid grid-cols-[minmax(0,1fr)] gap-3">
            {/* Pick-up time */}
            <div className="bg-background border border-border rounded-md p-4">
              <label htmlFor="calc-pickup-time" className="block text-[10px] tracking-[0.2em] uppercase text-primary mb-3">
                {t("calc.pickupTime")}
              </label>
              <input
                id="calc-pickup-time"
                type="time"
                value={pickupTime}
                onChange={(e) => onTime(e.target.value)}
                className="w-full min-w-0 bg-background border border-border rounded-sm px-3 py-2 text-base text-foreground"
              />
            </div>

            {/* Passengers */}
            {!isFixed && (
              <div className="bg-background border border-border rounded-md p-4">
                <label className="block text-[10px] tracking-[0.2em] uppercase text-primary mb-3">
                  {t("calc.passengers")}
                </label>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => setPax((p) => Math.max(1, p - 1))}
                    aria-label={t("seoUi.uiTranslations.Decrease passengers")}
                    className="w-10 h-10 shrink-0 border border-border text-primary rounded-sm hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="font-display text-3xl min-w-[3rem] text-center">{pax}</div>
                  <button
                    onClick={() => setPax((p) => Math.min(MAX_PASSENGERS, p + 1))}
                    aria-label={t("seoUi.uiTranslations.Increase passengers")}
                    className="w-10 h-10 shrink-0 border border-border text-primary rounded-sm hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground text-center mt-2">
                  {t("calc.maxPax")}
                </p>

                <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-border">
                  <span className="min-w-0 text-sm text-foreground flex items-center gap-2">
                    <Moon className="w-4 h-4 shrink-0" /> {t("calc.nightRate")}
                  </span>
                  <button
                    onClick={() => setNight((n) => !n)}
                    className={`relative w-12 h-6 shrink-0 rounded-full transition-colors ${night ? "bg-primary" : "bg-muted"}`}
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
              </div>
            )}

            {isFixed && (
              <div className="bg-background border border-border rounded-md p-4 flex items-center justify-between gap-3">
                <span className="min-w-0 text-sm text-foreground flex items-center gap-2">
                  <Moon className="w-4 h-4 shrink-0" /> {t("calc.nightRate")}
                </span>
                <button
                  onClick={() => setNight((n) => !n)}
                  className={`relative w-12 h-6 shrink-0 rounded-full transition-colors ${night ? "bg-primary" : "bg-muted"}`}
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
            <div className={`min-w-0 ${compact ? "col-span-2" : ""} rounded-md p-4 text-center border border-primary bg-gradient-to-br from-primary/10 to-background`}>
              <div className="font-display text-5xl text-primary leading-none mb-1">€{total}</div>
              {night && <p className="text-sm text-foreground mt-2 mb-2">{t("calc.nightIncluded")}</p>}
              <p className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground mb-3">
                {t("calc.fixedPrice")}
                {night && ` · ${t("calc.base")} €${base} + ${t("calc.nightSurcharge")} €${nightExtra}`}
                {isTour && ` · ${t("calc.perVehicle")}`}
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button className="w-full min-w-0 h-auto min-h-10 px-4 gap-2 bg-primary text-primary-foreground hover:bg-primary/80 uppercase text-[11px] leading-tight font-bold py-2">
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span className="min-w-0">{t("calc.bookWhatsapp")}</span>
                </Button>
              </a>
              <Button asChild variant="outline" className="w-full min-w-0 h-auto min-h-10 mt-2 px-4 gap-2 py-2 text-sm border-foreground/20 text-foreground hover:bg-foreground/10">
                <a href={emailUrl}><Mail className="w-4 h-4 shrink-0" /><span className="min-w-0">{t("calc.bookEmail")}</span></a>
              </Button>
              <div className="flex flex-wrap justify-center items-center gap-x-4 gap-y-2 mt-4">
                {(t("calc.includes", { returnObjects: true }) as string[]).slice(0, -1).map((item) => (
                  <span key={item} className="text-[9px] tracking-[0.15em] uppercase text-muted-foreground">
                    <span className="text-primary">✓</span> {item}
                  </span>
                ))}
                {!hideChildSeats && <a href={linkPath("/child-seats", i18n.language)} className="text-[9px] text-primary hover:text-primary/80 underline underline-offset-2"><span aria-hidden="true" className="text-primary">✓</span> {t("calc.childSeatsLink")}</a>}
                <a
                  href={`https://wa.me/306949393700?text=${encodeURIComponent(t("calc.askOtherMsg"))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[9px] tracking-[0.15em] uppercase text-primary hover:text-primary/80 underline underline-offset-2"
                >
                  ✉ {t("calc.askOther")}
                </a>
              </div>
            </div>
            </div>
          </div>
        </div>
        <div className="mt-4 text-center"><CancellationPolicy /></div>
        {home && <div data-homepage-fares className="mt-8">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-center mb-2">{t("calc.priceList.title")}</h2>
          <p className="mb-5 text-center text-xs text-muted-foreground">Mercedes Vito VIP • {t("calc.priceList.pax")} • <a href={linkPath("/child-seats", i18n.language)} className="text-primary underline underline-offset-2">{t("calc.childSeatsLink")}</a></p>
          {([["transfers", homepageFares.filter((f) => "path" in f && !("perVehicle" in f))], ["tours", homepageFares.filter((f) => "perVehicle" in f)]] as const).map(([group, fares]) => (
            <div key={group} className="mb-5">
              <h3 className="text-primary uppercase tracking-[0.2em] text-xs mb-2">{t(`calc.priceList.${group}`)}{` (${t("calc.perVehicle")})`}</h3>
              <p className="mb-3 text-xs text-muted-foreground leading-relaxed">{group === "transfers" ? t("bookingInfo.meetingPoint", { waitingHours: bookingPolicy.freeWaitingHours }) : t("bookingInfo.tourIncludes")}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {fares.map((fare) => {
                  const label = t(`calc.priceList.${fare.key}`);
                  const price = `${"from" in fare ? `${t("calc.priceList.from")} ` : ""}€${fare.price}`;
                  const upper = "upperPrice" in fare ? `(€${fare.upperPrice} ${t("calc.priceList.forFiveToSeven")})` : "";
                  const msg = t("calc.priceList.waMsg", { item: "duration" in fare ? `${label} (${t(`calc.priceList.${fare.duration}`)})` : label, price: [price, upper].filter(Boolean).join(" ") });
                  return (
                    <div key={fare.key} className="flex items-center gap-2 rounded-md border border-primary/20 bg-background px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <h4 className="font-display text-sm font-semibold leading-tight">{"duration" in fare ? <a href={linkPath(fare.path, i18n.language)} className="hover:text-primary underline-offset-2 hover:underline">{label}</a> : label}</h4>
                          {"duration" in fare && <span className="shrink-0 rounded-full border border-primary px-1.5 py-px text-[9px] uppercase tracking-wider text-primary">{t(`calc.priceList.${fare.duration}`)}</span>}
                        </div>
                      </div>
                      <p className="shrink-0 text-end font-display font-bold text-primary leading-tight"><bdi dir="ltr" className="text-base">{price}</bdi>{upper && <span className="block text-[10px] font-normal text-primary/80"><bdi dir="ltr">{upper}</bdi></span>}</p>
                      <a href={`https://wa.me/306949393700?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" aria-label={`${t("calc.priceList.book")}: ${label}`} className="shrink-0 inline-flex items-center gap-1 rounded-md bg-primary px-2 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
                        <MessageCircle className="w-3.5 h-3.5" /><span className="hidden sm:inline">WhatsApp</span>
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="text-sm text-foreground/80"><bdi>{t("calc.priceList.nightNote")}</bdi></p>
          <p className="mt-2 text-sm"><a href={linkPath(VIP_TOURS_PATH, i18n.language)} className="text-primary underline underline-offset-2 hover:text-primary/80">{t("calc.priceList.allTours")}</a></p>
        </div>}
      </div>
    </section>
  );
};

export default PriceCalculator;
