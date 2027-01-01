// Lead capture: saves chat questions and booking requests, and emails the
// business only for booking requests that include valid contact details.

const LEAD_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-lead-email`;
const PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export type AiChatLead = {
  type: "ai_chat_lead";
  name?: string;
  email?: string;
  phone?: string;
  pickup?: string;
  destination?: string;
  travelDate?: string;
  passengers?: string;
  message: string;
};

export type BookingRequest = {
  type: "booking_request";
  name: string;
  email: string;
  phone: string;
  service: string;
  /** Booking reference shown to the customer, HA-YYMMDD-XXXX. */
  reference: string;
  /** English route name for the notification subject. */
  route: string;
  luggage?: number;
  vehicle?: string;
  totalPrice?: string;
  pickup: string;
  dropoff: string;
  travelDate: string;
  travelTime: string;
  passengers: string;
  childSeatChild?: number;
  childSeatBack?: number;
  childSeatBooster?: number;
  flight?: string;
  notes?: string;
  pageUrl: string;
  language: string;
};

export const captureLead = (lead: AiChatLead | BookingRequest): Promise<boolean> =>
  fetch(LEAD_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify(lead),
  })
    .then(async (resp) => {
      if (!resp.ok) {
        console.error("lead capture failed:", resp.status, await resp.text().catch(() => ""));
        return false;
      }
      const result = await resp.json().catch(() => null);
      // A booking request counts as sent only when the notification email went out.
      return result?.saved === true && (lead.type !== "booking_request" || result.emailSent === true);
    })
    .catch((e) => {
      console.error("lead capture error:", e);
      return false;
    });
