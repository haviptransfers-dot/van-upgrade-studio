import TransferBookingForm from "@/components/TransferBookingForm";
import { bookingPolicy } from "@/data/bookingPolicy";
import { useTranslation } from "react-i18next";
import { MessageCircle } from "lucide-react";
import { linkPath } from "@/lib/languagePaths";
import { bookingVehicles, homepageFares } from "@/data/homepageFares";
import { VIP_TOURS_PATH } from "@/lib/vipToursLink";
import type { BookingService } from "@/lib/transferBooking";

const PriceCalculator = ({hideChildSeats = false, initialService, home = false}: {hideChildSeats?: boolean; initialService?: BookingService; home?: boolean}) => {
  const {t, i18n} = useTranslation();
  return (<section id="calculator" data-testid="booking-section" className="py-8 md:py-10 px-4 bg-card">
    <div className="container px-0 md:px-6 mx-auto max-w-4xl">
      <header className="text-center mb-6">
        <p className="text-primary uppercase tracking-[0.2em] text-xs mb-3">{t("calc.eyebrow")}</p>
        <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold">{t("calc.title1")} <span className="text-primary">{t("calc.title2")}</span></h2>
      </header>
      <TransferBookingForm hideChildSeats={hideChildSeats} initialService={initialService} />
        {home && <div data-homepage-fares className="mt-8">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-center mb-2">{t("calc.priceList.title")}</h2>
          <p className="mb-5 text-center text-xs text-muted-foreground">Mercedes Vito VIP / Mercedes V-Class VIP • {t("calc.priceList.pax")} • <a href={linkPath("/child-seats", i18n.language)} className="text-primary underline underline-offset-2">{t("calc.childSeatsLink")}</a></p>
          {([["transfers", homepageFares.filter((f) => !("night" in f) && !("perVehicle" in f))], ["tours", homepageFares.filter((f) => "perVehicle" in f)]] as const).map(([group, fares]) => (
            <div key={group} className="mb-5">
              <h3 className="text-primary uppercase tracking-[0.2em] text-xs mb-2">{t(`calc.priceList.${group}`)}{` (${t("calc.perVehicle")})`}</h3>
              <p className="mb-3 text-xs text-muted-foreground leading-relaxed">{group === "transfers" ? t("bookingInfo.meetingPoint", { waitingHours: bookingPolicy.freeWaitingHours }) : t("bookingInfo.tourIncludes")}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {fares.map((fare) => {
                  const label = t(`calc.priceList.${fare.key}`);
                  const vehiclePrices = bookingVehicles.map(vehicle => {
                    const supplement = "perVehicle" in fare ? vehicle.tour : vehicle.transfer;
                    return {
                      vehicle,
                      price: `${"from" in fare ? `${t("calc.priceList.from")} ` : ""}€${fare.price + supplement}`,
                      upper: "upperPrice" in fare ? `(€${fare.upperPrice + supplement} ${t("calc.priceList.forFiveToSeven")})` : "",
                    };
                  });
                  const msg = t("calc.priceList.waMsg", { item: "duration" in fare ? `${label} (${t(`calc.priceList.${fare.duration}`)})` : label, price: [vehiclePrices[0].price, vehiclePrices[0].upper].filter(Boolean).join(" ") });
                  return (
                    <div key={fare.key} data-fare-key={fare.key} className="flex items-center gap-2 rounded-md border border-primary/20 bg-background px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <h4 className="font-display text-sm font-semibold leading-tight">{"duration" in fare ? <a href={linkPath(fare.path, i18n.language)} className="hover:text-primary underline-offset-2 hover:underline">{label}</a> : label}</h4>
                          {"duration" in fare && <span className={`${fare.key === "nafplio" || fare.key === "meteora" || fare.key === "delphi" ? "max-w-full whitespace-normal" : "shrink-0"} rounded-full border border-primary px-1.5 py-px text-[9px] uppercase tracking-wider text-primary`}>{t(`calc.priceList.${fare.duration}`)}</span>}
                        </div>
                      </div>
                      <div className="shrink-0 text-end font-display font-bold text-primary leading-tight">
                        {vehiclePrices.map(({ vehicle, price, upper }) => (
                          <p key={vehicle.key} data-vehicle-price={vehicle.key} className={vehicle.key === "vclass" ? "mt-1.5 border-t border-primary/15 pt-1.5" : ""}>
                            <span className="mb-0.5 block font-sans text-[9px] font-semibold uppercase tracking-wide text-foreground/70">{vehicle.label}</span>
                            <bdi dir="ltr" className="text-base">{price}</bdi>
                            {upper && <span className="block text-[10px] font-normal text-primary/80"><bdi dir="ltr">{upper}</bdi></span>}
                          </p>
                        ))}
                      </div>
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
