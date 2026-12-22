import { bookingEnglishRoutes, bookingFare, vehicleLabel, type BookingService } from "@/lib/transferBooking";
import type { BookingVehicle } from "@/data/homepageFares";

type Capture = { capture?: (event: string, properties: Record<string, unknown>) => void };

/**
 * Reports a confirmed booking to the existing PostHog loader. Only trip facts are
 * sent: never the customer's name, phone, email, addresses or comments.
 */
export function trackBookingSubmitted(booking: { service: BookingService; passengers: number; night: boolean; vehicle: BookingVehicle }, language: string) {
  const properties = {
    route: bookingEnglishRoutes[booking.service],
    passengers: booking.passengers,
    price: bookingFare(booking.service, booking.passengers, booking.night, booking.vehicle),
    language: language.split("-")[0],
    vehicle: vehicleLabel(booking.vehicle),
  };
  try {
    (window as unknown as { posthog?: Capture }).posthog?.capture?.("booking_form_submitted", properties);
  } catch {
    /* analytics must never affect a confirmed booking */
  }
  return properties;
}
