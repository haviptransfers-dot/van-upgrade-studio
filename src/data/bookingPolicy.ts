import type { TFunction } from "i18next";

export const bookingPolicy = {
  transferCancellationHours: 24,
  dayTripCancellationHours: 48,
  maxSuitcases: 7,
  freeWaitingHours: 1,
} as const;

export function cancellationFaq(t: TFunction) {
  return {
    q: t("bookingInfo.cancellationTitle"),
    a: t("bookingInfo.cancellationText", {
      transferHours: bookingPolicy.transferCancellationHours,
      dayTripHours: bookingPolicy.dayTripCancellationHours,
    }),
  };
}