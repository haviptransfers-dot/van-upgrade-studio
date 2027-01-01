import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/resend";
// Booking requests go to both business inboxes. Resend test mode only delivers to the
// account owner's exact address (Gmail ignores dots, so this reaches h.a.viptransfers@gmail.com),
// so when the pair is refused the request is still delivered to the owner's inbox.
const OWNER_EMAIL = "haviptransfers@gmail.com";
const NOTIFY_EMAILS = [OWNER_EMAIL, "info@haviptransfers.gr"];
// onboarding@resend.dev only delivers to the Resend account owner.
// To email any address, verify a domain in Resend and change this sender.
const FROM_EMAIL = "H&A Tours EE Website <onboarding@resend.dev>";

// Same contact rules as src/lib/contactValidation.ts.
const nameField = z.string().trim().min(2).max(200);
const emailField = z.string().trim().max(200).email();
const phoneField = z
  .string()
  .trim()
  .max(50)
  .regex(/^[+\d\s\-()]+$/)
  .refine((value) => {
    const digits = value.replace(/\D/g, "").length;
    return digits >= 7 && digits <= 20;
  }, "Phone needs at least 7 digits");

// Same 24-hour minimum notice (Athens time) as src/lib/bookingNotice.ts.
const athensClock = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Athens", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
const athensWallClock = (instant: number) => {
  const part = Object.fromEntries(athensClock.formatToParts(instant).map((item) => [item.type, item.value]));
  return Date.UTC(Number(part.year), Number(part.month) - 1, Number(part.day), Number(part.hour), Number(part.minute));
};
const tooSoon = (date: string, time: string) => {
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const clock = /^([01]\d|2[0-3]):([0-5]\d)/.exec(time);
  if (!day || !clock) return false;
  const wall = Date.UTC(Number(day[1]), Number(day[2]) - 1, Number(day[3]), Number(clock[1]), Number(clock[2]));
  const guess = wall - (athensWallClock(wall) - wall);
  return wall - (athensWallClock(guess) - guess) - Date.now() < 24 * 3600000;
};

// Same reference format as the main booking form: HA-YYMMDD-XXXX.
const newReference = () => {
  const day = Object.fromEntries(athensClock.formatToParts(Date.now()).map((item) => [item.type, item.value]));
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(4)), (value) => "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"[value % 36]).join("");
  return `HA-${day.year.slice(2)}${day.month}${day.day}-${suffix}`;
};

const LeadSchema = z.discriminatedUnion("type", [
  // Chat questions are stored only; they never trigger an email.
  z.object({
    type: z.literal("ai_chat_lead"),
    name: z.string().max(200).optional(),
    email: z.string().max(200).optional(),
    phone: z.string().max(50).optional(),
    pickup: z.string().max(300).optional(),
    destination: z.string().max(300).optional(),
    travelDate: z.string().max(50).optional(),
    passengers: z.string().max(20).optional(),
    message: z.string().min(1).max(5000),
  }),
  z.object({
    type: z.literal("booking_request"),
    name: nameField,
    email: emailField,
    phone: phoneField,
    service: z.string().trim().min(1).max(300),
    // Optional so requests from an older published page are still accepted.
    reference: z.string().regex(/^HA-\d{6}-[0-9A-Z]{4}$/).optional(),
    route: z.string().trim().min(1).max(100).optional(),
    luggage: z.number().int().min(0).max(7).optional(),
    // Optional so requests from an older published page are still accepted.
    vehicle: z.enum(["Vito VIP", "V-Class VIP"]).optional(),
    totalPrice: z.string().trim().regex(/^€\d{1,5}$/).optional(),
    pickup: z.string().trim().min(1).max(300),
    dropoff: z.string().trim().min(1).max(300),
    travelDate: z.string().trim().min(1).max(50),
    travelTime: z.string().trim().min(1).max(50),
    passengers: z.string().trim().min(1).max(20),
    childSeatChild: z.number().int().min(0).max(4).optional(),
    childSeatBack: z.number().int().min(0).max(4).optional(),
    childSeatBooster: z.number().int().min(0).max(4).optional(),
    flight: z.string().trim().max(100).optional(),
    notes: z.string().trim().max(2000).optional(),
    pageUrl: z.string().trim().url().max(500),
    language: z.string().trim().min(2).max(10),
  }),
]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const row = (label: string, value?: string | number | null) =>
  value
    ? `<tr><td style="padding:6px 12px;color:#888;vertical-align:top">${label}</td><td style="padding:6px 12px">${escapeHtml(String(value))}</td></tr>`
    : "";

const contactRow = (label: string, value: string) =>
  `<tr><td style="padding:8px 12px;font-weight:bold;vertical-align:top;white-space:nowrap">${label}:</td><td style="padding:8px 12px;font-weight:bold">${escapeHtml(value)}</td></tr>`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    let payload: unknown;
    try {
      payload = await req.json();
    } catch {
      return json({ error: "Invalid JSON body" }, 400);
    }
    const parsed = LeadSchema.safeParse(payload);
    if (!parsed.success) {
      return json({ error: parsed.error.flatten().fieldErrors }, 400);
    }
    const lead = parsed.data;
    if (lead.type === "booking_request" && tooSoon(lead.travelDate, lead.travelTime)) {
      return json({ error: { travelTime: ["Bookings need at least 24 hours' notice. Please contact us on WhatsApp: +30 694 939 3700"] } }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    if (lead.type === "ai_chat_lead") {
      const { error } = await supabase.from("ai_chat_leads").insert({
        name: lead.name ?? null,
        email: lead.email ?? null,
        phone: lead.phone ?? null,
        pickup: lead.pickup ?? null,
        destination: lead.destination ?? null,
        travel_date: lead.travelDate ?? null,
        passengers: lead.passengers ?? null,
        message: lead.message,
      });
      if (error) throw new Error(`DB insert failed: ${error.message}`);
      return json({ saved: true, emailSent: false });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!LOVABLE_API_KEY || !RESEND_API_KEY) {
      throw new Error("Email service is not configured");
    }

    const route = `${lead.service}: ${lead.pickup} → ${lead.dropoff}`;
    const reference = lead.reference ?? newReference();
    const night = /^([01]\d|2[0-3]):[0-5]\d$/.test(lead.travelTime) && lead.travelTime <= "05:00";
    const luggage = lead.luggage === undefined ? "Not specified" : String(lead.luggage);
    const hasSeats = lead.childSeatChild !== undefined || lead.childSeatBack !== undefined || lead.childSeatBooster !== undefined;
    const seatLines = hasSeats ? [
      `Child seat (1–4 years): ${lead.childSeatChild ?? 0}`,
      `Booster with back (4–12 years): ${lead.childSeatBack ?? 0}`,
      `Booster seat (6–12 years): ${lead.childSeatBooster ?? 0}`,
    ] : [];
    const { error } = await supabase.from("booking_attempts").insert({
      route,
      travel_date: lead.travelDate,
      passengers: lead.passengers,
      contact_name: lead.name,
      contact_email: lead.email,
      contact_phone: lead.phone,
      service: lead.service,
      pickup: lead.pickup,
      dropoff: lead.dropoff,
      travel_time: lead.travelTime,
      flight: lead.flight || null,
      notes: [`Booking reference: ${reference}`, lead.notes, ...seatLines, `Luggage: ${luggage}`].filter(Boolean).join('\n'),
      quoted_price: lead.totalPrice ? Number(lead.totalPrice.slice(1)) : null,
      night_rate: night,
      page_url: lead.pageUrl,
      language: lead.language,
    });
    if (error) throw new Error(`DB insert failed: ${error.message}`);

    // Same subject as the main booking form's notification.
    const subject = `New booking request ${reference} – ${lead.route ?? lead.service}`;
    const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
      <table style="border-collapse:collapse;width:100%;background:#fdf7e8;border:1px solid #D4A83A;margin-bottom:16px">
        ${contactRow("Name", lead.name)}${contactRow("Email", lead.email)}${contactRow("Phone / WhatsApp", lead.phone)}
      </table>
      <h2 style="color:#0D0D0D;border-bottom:2px solid #D4A83A;padding-bottom:8px">${escapeHtml(subject)}</h2>
      <table style="border-collapse:collapse;width:100%">${
        row("Booking reference", reference) +
        row("Service", lead.service) +
        row("Vehicle", lead.vehicle) +
        row("Night Rate", night ? "Yes" : "No") +
        row("Total Price", lead.totalPrice) +
        row("Pickup", lead.pickup) +
        row("Drop-off", lead.dropoff) +
        row("Date", lead.travelDate) +
        row("Time", lead.travelTime) +
        row("Passengers", lead.passengers) +
        (hasSeats ? row("Child seat (1–4 years)", String(lead.childSeatChild ?? 0)) + row("Booster with back (4–12 years)", String(lead.childSeatBack ?? 0)) + row("Booster seat (6–12 years)", String(lead.childSeatBooster ?? 0)) : "") +
        row("Luggage", luggage) +
        row("Flight / Ship #", lead.flight) +
        row("Notes", lead.notes) +
        row("Page URL", lead.pageUrl) +
        row("Site language", lead.language)
      }</table>
      <p style="color:#888;font-size:12px;margin-top:16px">Sent automatically from haviptransfers.gr. Press Reply to answer the customer.</p>
    </div>`;
    // Same compact layout as the main booking form's notification: one line per field, one blank line between sections.
    const text = [
      [`Booking reference: ${reference}`, `Name: ${lead.name}`, `Telephone (WhatsApp & Viber): ${lead.phone}`, `Email: ${lead.email}`],
      [`Service: ${lead.service}`, ...(lead.vehicle ? [`Vehicle: ${lead.vehicle}`] : []), `Pickup: ${lead.pickup}`, `Destination: ${lead.dropoff}`, `Flight number or Ship name: ${lead.flight || ""}`, `Date: ${lead.travelDate}`, `Time: ${lead.travelTime}`],
      [`Passengers: ${lead.passengers}`, ...seatLines, `Luggage: ${luggage}`],
      [`Night Rate: ${night ? "Yes" : "No"}`, ...(lead.totalPrice ? [`Total Price: ${lead.totalPrice}`] : [])],
      [`Additional information: ${lead.notes || ""}`, `Language: ${lead.language}`, `Sent from: Iris chat – ${lead.pageUrl}`],
    ].map((section) => section.join("\n")).join("\n\n");

    const send = (to: string[]) =>
      fetch(`${GATEWAY_URL}/emails`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "X-Connection-Api-Key": RESEND_API_KEY,
        },
        body: JSON.stringify({ from: FROM_EMAIL, to, reply_to: lead.email, subject, html, text }),
      });

    let recipients = NOTIFY_EMAILS;
    let resendResp = await send(recipients);
    if (!resendResp.ok) {
      console.error(`Resend gateway refused both inboxes [${resendResp.status}]: ${await resendResp.text()}`);
      recipients = [OWNER_EMAIL];
      resendResp = await send(recipients);
    }

    if (!resendResp.ok) {
      const errorBody = await resendResp.text();
      console.error(`Resend gateway failed [${resendResp.status}]: ${errorBody}`);
      // The request is already saved in the database — report email failure but don't lose it.
      return json({ saved: true, emailSent: false, reference, status: resendResp.status, details: errorBody });
    }

    const sent = await resendResp.json().catch(() => ({}));
    return json({ saved: true, emailSent: true, reference, recipients, emailId: sent?.id ?? null });
  } catch (e) {
    console.error("send-lead-email error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
