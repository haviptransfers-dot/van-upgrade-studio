import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { MAX_PASSENGERS } from "@/lib/languagePaths";
import { AnimatePresence, motion } from "framer-motion";
import { X, Send, Loader2, MessageCircle, Trash2, RotateCcw, ArrowLeft, Mail, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { captureLead } from "@/lib/leadCapture";
import { validateContact, type ContactErrors } from "@/lib/contactValidation";
import { bookingFare, bookingServices, localDate, nightBookingTime, vehicleKeys, vehicleLabel, bookingSeatCounts, bookingSeatDescription, bookingReference, bookingEnglishRoutes, seatTypes, type SeatType, type BookingService } from "@/lib/transferBooking";
import { readChatSeats } from "@/lib/childSeatChat";
import { readChatBooking, type ChatBooking } from "@/lib/irisBooking";
import { bookingNoticeCopy, bookingTooSoon, NOTICE_WHATSAPP_URL } from "@/lib/bookingNotice";
import { NIGHT_SURCHARGE, type BookingVehicle } from "@/data/homepageFares";
import { bookingFormCopy } from "@/data/bookingFormCopy";
import irisAvatar from "@/assets/iris-face.webp.asset.json";
import irisPortrait from "@/assets/iris-concierge.webp.asset.json";
import { hostedImageUrl } from "@/lib/mediaUrl";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputTextarea, PromptInputFooter, PromptInputSubmit } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";

type Msg = { role: "user" | "assistant"; content: string; error?: boolean };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
const PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const WHATSAPP_URL = "https://wa.me/306949393700";

// Open the native picker anywhere on the field (desktop browsers otherwise
// only open it from the small icon).
const openPicker = (e: React.SyntheticEvent<HTMLInputElement>) => {
  try { e.currentTarget.showPicker?.(); } catch { /* unsupported or not user-initiated */ }
};

const ChatBot = ({ initiallyOpen = false, compactLauncher = false, openRequest = 0, onOpenChange }: { initiallyOpen?: boolean; compactLauncher?: boolean; openRequest?: number; onOpenChange?: (open: boolean) => void }) => {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(initiallyOpen);
  useEffect(() => { if (openRequest) setOpen(true); }, [openRequest]);
  useEffect(() => { onOpenChange?.(open); }, [open, onOpenChange]);
  const [messages, setMessages] = useState<Msg[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading, open]);
  const [showBooking, setShowBooking] = useState(false);
  // What happened to the latest booking request, so Iris never claims more than was really sent.
  const requestStatus = useRef("");
  const sentRequests = useRef(new Set<string>());
  const [seats, setSeats] = useState<SeatType[]>([]);
  const seatCounts = bookingSeatCounts(seats);
  const seatCopy = bookingFormCopy(i18n.language);
  const seatNames = {child: seatCopy.childSeat, back: seatCopy.backSeat, booster: seatCopy.boosterSeat};

  // Booking form state
  const [booking, setBooking] = useState({
    name: "",
    email: "",
    phone: "",
    service: "",
    vehicle: "vito" as BookingVehicle,
    pickup: "",
    dropoff: "",
    date: "",
    time: "",
    pax: "2",
    flight: "",
    notes: "",
  });
  const [contactErrors, setContactErrors] = useState<ContactErrors>({});
  const [contactChecked, setContactChecked] = useState(false);

  // Name, email and phone must be valid before any booking request is sent.
  const checkContact = () => {
    const errors = validateContact({ name: booking.name, email: booking.email, phone: booking.phone });
    setContactErrors(errors);
    setContactChecked(true);
    return Object.keys(errors).length === 0;
  };

  const updateBookingField = (key: keyof typeof booking, value: string) => {
    const next = { ...booking, [key]: value };
    setBooking(next);
    if (contactChecked && (key === "name" || key === "email" || key === "phone")) {
      setContactErrors(validateContact({ name: next.name, email: next.email, phone: next.phone }));
    }
  };

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([
        {
          role: "assistant",
          content: t("chat.welcome"),
        },
      ]);
    }
  }, [open, messages.length, t]);

  // Remove a customer message together with Iris's reply that follows it.
  const deleteMessage = (index: number) => {
    if (loading) return;
    setMessages((prev) => {
      let end = index + 1;
      while (end < prev.length && prev[end].role === "assistant") end++;
      return [...prev.slice(0, index), ...prev.slice(end)];
    });
  };

  // Clear the whole conversation; the welcome effect restores the greeting.
  const clearChat = () => {
    if (loading) return;
    setMessages([]);
    setSeats([]);
    setInput("");
    requestStatus.current = "";
  };

  // Sends one booking request to the business and returns what the customer may be told.
  const sendRequest = async (request: ChatBooking): Promise<Msg> => {
    const reference = bookingReference();
    const night = nightBookingTime(request.time);
    const sent = await captureLead({
      type: "booking_request",
      reference,
      route: bookingEnglishRoutes[request.service],
      name: request.name,
      email: request.email,
      phone: request.phone,
      service: t(`calc.services.${request.service}`),
      vehicle: vehicleLabel(request.vehicle),
      totalPrice: `€${bookingFare(request.service, request.passengers, night, request.vehicle)}`,
      pickup: request.pickup,
      dropoff: request.dropoff,
      travelDate: request.date,
      travelTime: request.time,
      passengers: String(request.passengers),
      luggage: request.luggage ?? undefined,
      childSeatChild: request.child,
      childSeatBack: request.back,
      childSeatBooster: request.booster,
      flight: request.flight || undefined,
      notes: request.notes || undefined,
      pageUrl: window.location.href,
      language: i18n.language.split("-")[0],
    });
    requestStatus.current = sent ? `received, reference ${reference}` : "sending failed";
    const copy = bookingNoticeCopy(i18n.language);
    return sent
      ? { role: "assistant", content: `✅ ${copy.received}\n\n${bookingFormCopy(i18n.language).success.replace("{{reference}}", reference)}` }
      : { role: "assistant", content: copy.failed, error: true };
  };

  // Adds the outcome below Iris's reply, dropping a reply that held nothing but the hand-over line.
  const showVerdict = (verdict: Msg) =>
    setMessages((prev) => [...prev.filter((m, i) => i < prev.length - 1 || m.content || m.role === "user"), verdict]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: Msg = { role: "user", content: text.trim() };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setLoading(true);

    // Save the lead + notify the business (fire-and-forget, never blocks chat)
    captureLead({
      type: "ai_chat_lead",
      name: booking.name || undefined,
      email: booking.email || undefined,
      phone: booking.phone || undefined,
      pickup: booking.pickup || undefined,
      destination: booking.dropoff || undefined,
      travelDate: booking.date || undefined,
      passengers: booking.pax || undefined,
      message: userMsg.content,
    });

    // Tag user language so Claude replies in the right one
    const langHint = `[Page language: ${i18n.language.split("-")[0]}]\n${requestStatus.current ? `[Booking request: ${requestStatus.current}]\n` : ""}${userMsg.content}`;
    const apiMessages = next.map((m, i) =>
      i === next.length - 1 && m.role === "user" ? { ...m, content: langHint } : m
    );

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: apiMessages, handover: true }),
      });

      if (!resp.ok || !resp.body) throw new Error("stream failed");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      let done = false;
      while (!done) {
        const { done: d, value } = await reader.read();
        if (d) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") {
            done = true;
            break;
          }
          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              assistantText += delta;
              setMessages((prev) => {
                const copy = [...prev];
                copy[copy.length - 1] = { role: "assistant", content: readChatBooking(readChatSeats(assistantText).text).text };
                return copy;
              });
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }
      if (!assistantText.trim()) throw new Error("empty reply");
      const requestedSeats = readChatSeats(assistantText).seats;
      if (requestedSeats) setSeats(requestedSeats);
      // Iris has every detail: really send the request before anything is said about it.
      const handover = readChatBooking(assistantText);
      const signature = JSON.stringify(handover.booking ?? null);
      if (handover.invalid) {
        requestStatus.current = "sending failed";
        showVerdict({ role: "assistant", content: noticeCopy.failed, error: true });
      } else if (handover.booking && !sentRequests.current.has(signature)) {
        if (bookingTooSoon(handover.booking.date, handover.booking.time)) {
          showVerdict({ role: "assistant", content: noticeCopy.tooSoon, error: true });
        } else {
          const verdict = await sendRequest(handover.booking);
          if (!verdict.error) sentRequests.current.add(signature);
          showVerdict(verdict);
        }
      }
    } catch (e) {
      console.error(e);
      setMessages((prev) => {
        const copy = [...prev];
        if (copy.length && copy[copy.length - 1].role === "assistant" && !copy[copy.length - 1].content) copy.pop();
        return [...copy, { role: "assistant", content: t("chat.error"), error: true }];
      });
    } finally {
      setLoading(false);
    }
  };

  const serviceLabel = booking.service ? t(`calc.services.${booking.service}`) : "";
  const nightPickup = nightBookingTime(booking.time);
  const noticeCopy = bookingNoticeCopy(i18n.language);
  // Under 24 hours' notice (Athens time) Iris sends nothing and points to WhatsApp.
  const tooSoon = bookingTooSoon(booking.date, booking.time);
  const vehicleCopy = bookingFormCopy(i18n.language).vehicle;
  const paxCount = Number(booking.pax);
  // Same fare rules as the main booking form: route, passenger tier, vehicle and night rate.
  const totalPrice = booking.service && Number.isInteger(paxCount) && paxCount >= 1 && paxCount <= MAX_PASSENGERS
    ? `€${bookingFare(booking.service as BookingService, paxCount, nightPickup, booking.vehicle)}`
    : "";

  const buildBookingText = () => {
    return (
      `New booking request from H&A Tours EE website:\n\n` +
      `Name: ${booking.name}\n` +
      `Email: ${booking.email}\n` +
      `Phone / WhatsApp: ${booking.phone}\n` +
      `Service: ${serviceLabel}\n` +
      `Vehicle: ${vehicleLabel(booking.vehicle)}\n` +
      `Pickup: ${booking.pickup}\n` +
      `Drop-off: ${booking.dropoff}\n` +
      `Date: ${booking.date}\n` +
      `Time: ${booking.time}${nightPickup ? ` (night rate +€${NIGHT_SURCHARGE} per trip)` : ""}\n` +
      `Passengers: ${booking.pax}\n` +
      `Child seats: ${bookingSeatDescription(seats)}\n` +
      `Total Price: ${totalPrice}\n` +
      `Flight / Ship #: ${booking.flight}\n` +
      `Notes: ${booking.notes}\n`
    );
  };

  const finishBooking = async () => {
    setShowBooking(false);
    const verdict = await sendRequest({
      service: booking.service as BookingService,
      vehicle: booking.vehicle,
      name: booking.name.trim(),
      email: booking.email.trim(),
      phone: booking.phone.trim(),
      pickup: booking.pickup,
      dropoff: booking.dropoff,
      date: booking.date,
      time: booking.time,
      passengers: paxCount,
      flight: booking.flight,
      notes: booking.notes,
      ...seatCounts,
    });
    setMessages((prev) => [
      ...prev,
      verdict.error ? verdict : { ...verdict, content: `${verdict.content}\n\n${seatCopy.seats}: ` + seatTypes.map(type => `${seatNames[type]}: ${seatCounts[type]}`).join(', ') },
    ]);
  };

  const submitBooking = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!checkContact()) return;
    if (bookingTooSoon(booking.date, booking.time)) return;
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }
    const subject = `New booking request — ${booking.name}`;
    window.location.href = `mailto:info@haviptransfers.gr?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(buildBookingText())}`;
    finishBooking();
  };

  const sendBookingWhatsapp = () => {
    if (!checkContact()) return;
    if (!booking.name || !booking.email || !booking.phone || !booking.service || !booking.pickup || !booking.dropoff || !booking.date || !booking.time) {
      alert(t("chat.bookingFillRequired") || "Please fill in all required fields first.");
      return;
    }
    if (bookingTooSoon(booking.date, booking.time)) return;
    const url = `https://wa.me/306949393700?text=${encodeURIComponent(buildBookingText())}`;
    window.open(url, "_blank", "noopener,noreferrer");
    finishBooking();
  };

  return (
    <>
      {/* Floating bubble + label — bottom-right on mobile, top-right on desktop */}
      <div data-testid="iris-launcher" data-compact={compactLauncher} className={`iris-launcher fixed bottom-[calc(1.5rem+var(--cookie-offset,0px))] left-4 sm:left-auto sm:bottom-[calc(6rem+var(--cookie-offset,0px))] sm:right-6 z-50 items-center gap-2 ${open ? "hidden" : "flex"}`}>
        <motion.button
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          onClick={() => setOpen((o) => !o)}
          aria-label="Open AI assistant"
          className="relative w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-2xl flex items-center justify-center hover:scale-110 transition-transform overflow-hidden ring-2 ring-primary/40"
        >
          <AnimatePresence mode="wait">
            {open ? (
              <motion.div key="x" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex items-center justify-center bg-primary">
                <X className="w-6 h-6" />
              </motion.div>
            ) : (
              <motion.div key="iris" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0">
                <img src={hostedImageUrl(irisAvatar.url)} alt="Iris · H&A Tours EE" width={160} height={160} className="w-full h-full object-cover" loading="lazy" decoding="async" />
              </motion.div>
            )}
          </AnimatePresence>
          {!open && (
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-primary ring-2 ring-background animate-pulse" />
          )}
        </motion.button>

        <AnimatePresence>
          {!open && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(true)}
              className="iris-launcher-label flex cursor-pointer bg-card border border-primary/40 rounded-full pl-3 pr-4 py-2 shadow-xl items-center gap-2 hover:border-primary hover:scale-105 transition-all"
            >
              <span className="relative flex w-2 h-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
              </span>
              <span className="text-xs font-display font-semibold text-foreground whitespace-nowrap">
                Iris · {t("seoUi.uiTranslations.Chat with us")}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Chat panel */}
      {createPortal(<AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-label="Iris · H&A Tours EE"
            className="fixed bottom-[calc(6rem+var(--cookie-offset,0px))] left-4 right-4 sm:left-auto sm:top-4 sm:bottom-[calc(6rem+var(--cookie-offset,0px))] sm:right-6 sm:w-[420px] z-[60] bg-card border border-primary/30 rounded-lg shadow-2xl flex flex-col overflow-hidden max-h-[calc(100dvh-7rem-var(--cookie-offset,0px))] sm:max-h-none"
          >
            {/* Header */}
            <div className="bg-card border-b border-primary/20 p-4 flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-full ring-1 ring-primary/30 overflow-hidden flex-shrink-0">
                <img src={hostedImageUrl(irisAvatar.url)} alt="Iris · H&A Tours EE" width={160} height={160} className="w-full h-full object-cover" loading="lazy" decoding="async" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display font-bold text-sm leading-tight text-foreground line-clamp-2">Iris · {t("chat.title")}</p>
                <p className="text-[10px] uppercase tracking-[0.12em] leading-tight text-muted-foreground truncate">{t("chat.subtitle")}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={clearChat} disabled={loading || messages.length <= 1} aria-label={t("chat.newChat")} title={t("chat.newChat")} className="text-muted-foreground hover:text-primary shrink-0 h-8 px-2 gap-1 text-[10px] uppercase tracking-wider">
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t("chat.newChat")}</span>
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close AI assistant" className="text-muted-foreground hover:text-foreground shrink-0">
                <X className="w-4 h-4" />
              </Button>
            </div>

            {showBooking ? (
              <form noValidate onSubmit={submitBooking} className="flex-1 overflow-y-auto p-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 mb-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setShowBooking(false)} className="h-8 px-2 gap-1 text-primary shrink-0">
                    <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                    {t("chat.bookingBack")}
                  </Button>
                  <p className="font-display font-bold text-base text-primary min-w-0 break-words">{t("chat.bookingTitle")}</p>
                </div>
                {([
                  { k: "name", type: "text", autoComplete: "name", placeholder: t("chat.bookingName"), error: t("chat.bookingErrName") },
                  { k: "email", type: "email", autoComplete: "email", placeholder: t("chat.bookingEmail"), error: t("chat.bookingErrEmail") },
                  { k: "phone", type: "tel", autoComplete: "tel", placeholder: t("chat.bookingPhonePlaceholder"), error: t("chat.bookingErrPhone") },
                ] as const).map((f) => (
                  <div key={f.k}>
                    <input
                      required
                      type={f.type}
                      autoComplete={f.autoComplete}
                      inputMode={f.k === "phone" ? "tel" : undefined}
                      aria-label={f.placeholder}
                      aria-invalid={contactErrors[f.k] ? true : undefined}
                      aria-describedby={contactErrors[f.k] ? `booking-${f.k}-error` : undefined}
                      placeholder={f.placeholder}
                      value={booking[f.k]}
                      onChange={(e) => updateBookingField(f.k, e.target.value)}
                      className={`w-full bg-background border rounded px-3 py-2 text-sm focus:border-primary outline-none ${contactErrors[f.k] ? "border-destructive" : "border-border"}`}
                    />
                    {contactErrors[f.k] && (
                      <p id={`booking-${f.k}-error`} role="alert" className="mt-1 text-xs text-destructive">
                        {f.error}
                      </p>
                    )}
                  </div>
                ))}
                <label className="block">
                  <span className="block text-xs text-muted-foreground mb-1">{t("chat.bookingService")}</span>
                  <select
                    required
                    value={booking.service}
                    onChange={(e) => setBooking({ ...booking, service: e.target.value })}
                    className="w-full min-w-0 bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                  >
                    <option value="" disabled>{t("chat.bookingService")}</option>
                    {bookingServices.map((key) => <option key={key} value={key}>{t(`calc.services.${key}`)}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="block text-xs text-muted-foreground mb-1">{vehicleCopy}</span>
                  <select
                    data-testid="iris-vehicle"
                    value={booking.vehicle}
                    onChange={(e) => setBooking({ ...booking, vehicle: e.target.value as BookingVehicle })}
                    className="w-full min-w-0 bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                  >
                    {vehicleKeys.map((key) => <option key={key} value={key}>{vehicleLabel(key)}</option>)}
                  </select>
                </label>
                {totalPrice && (
                  <p data-testid="iris-total" className="flex justify-between gap-2 text-sm">
                    <span className="text-muted-foreground">{t("calc.email.price")}</span>
                    <bdi dir="ltr" className="font-semibold text-primary">{totalPrice}</bdi>
                  </p>
                )}
                {(["pickup", "dropoff"] as const).map((k) => (
                  <input
                    key={k}
                    required
                    type="text"
                    aria-label={t(`chat.booking${k.charAt(0).toUpperCase() + k.slice(1)}`)}
                    placeholder={t(`chat.booking${k.charAt(0).toUpperCase() + k.slice(1)}`)}
                    value={booking[k]}
                    onChange={(e) => setBooking({ ...booking, [k]: e.target.value })}
                    className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                  />
                ))}
                <div className="grid grid-cols-2 gap-2">
                  <label className="block min-w-0">
                    <span className="block text-xs text-muted-foreground mb-1">{t("chat.bookingDate")}</span>
                    <input
                      required
                      type="date"
                      min={localDate()}
                      value={booking.date}
                      onClick={openPicker}
                      onChange={(e) => setBooking({ ...booking, date: e.target.value })}
                      className="w-full min-w-0 min-h-[40px] bg-background border border-border rounded px-2 py-2 text-sm text-foreground focus:border-primary outline-none cursor-pointer [color-scheme:dark]"
                    />
                  </label>
                  <label className="block min-w-0">
                    <span className="block text-xs text-muted-foreground mb-1">{t("chat.bookingTime")}</span>
                    <input
                      required
                      type="time"
                      step={900}
                      value={booking.time}
                      onClick={openPicker}
                      onChange={(e) => setBooking({ ...booking, time: e.target.value })}
                      className="w-full min-w-0 min-h-[40px] bg-background border border-border rounded px-2 py-2 text-sm text-foreground focus:border-primary outline-none cursor-pointer [color-scheme:dark]"
                    />
                  </label>
                </div>
                {tooSoon && (
                  <div role="alert" data-testid="iris-notice" className="rounded border border-primary/60 bg-primary/5 px-3 py-2 text-xs leading-relaxed">
                    <p>{noticeCopy.tooSoon}</p>
                    <a href={NOTICE_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 font-semibold text-primary underline">
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  </div>
                )}
                {nightPickup && (
                  <p role="status" className="flex items-start gap-2 text-xs text-primary">
                    <Moon className="w-4 h-4 shrink-0" />
                    <span className="min-w-0 break-words">{t("calc.nightIncluded")}</span>
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="number"
                    min={1}
                    max={MAX_PASSENGERS}
                    aria-label={t("chat.bookingPax")}
                    placeholder={t("chat.bookingPax")}
                    value={booking.pax}
                    onChange={(e) => setBooking({ ...booking, pax: e.target.value })}
                    className="w-full min-w-0 bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                  />
                  <input
                    type="text"
                    aria-label={t("chat.bookingFlight")}
                    placeholder={t("chat.bookingFlight")}
                    value={booking.flight}
                    onChange={(e) => setBooking({ ...booking, flight: e.target.value })}
                    className="w-full min-w-0 bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-primary">{seatCopy.freeSeats}</p>
                  {seatTypes.map(type => <label key={type} className="block text-xs text-muted-foreground">{seatNames[type]}
                    <select aria-label={seatNames[type]} value={seatCounts[type]} onChange={event => setSeats(previous => [...previous.filter(seat => seat !== type), ...Array<SeatType>(Number(event.target.value)).fill(type)])} className="mt-1 w-full min-w-0 bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none">
                      {[0, 1, 2, 3, 4].map(count => <option key={count} value={count}>{count}</option>)}
                    </select>
                  </label>)}
                </div>
                <textarea
                  rows={2}
                  placeholder={t("chat.bookingNotes")}
                  value={booking.notes}
                  onChange={(e) => setBooking({ ...booking, notes: e.target.value })}
                  className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none resize-none"
                />
                <div className="flex flex-col gap-2 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <Button type="submit" className="w-full min-w-0 justify-center bg-primary text-primary-foreground hover:bg-primary/80 gap-1.5">
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      Email
                    </Button>
                    <Button
                      type="button"
                      onClick={sendBookingWhatsapp}
                      className="w-full min-w-0 justify-center bg-whatsapp text-whatsapp-foreground hover:bg-whatsapp-hover gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      WhatsApp
                    </Button>
                  </div>
                  <Button type="button" variant="outline" onClick={() => setShowBooking(false)} className="w-full">
                    {t("chat.bookingCancel")}
                  </Button>
                </div>
              </form>
            ) : (
              <>
                {/* Messages */}
                <div ref={listRef} role="log" aria-live="polite" className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                <div className="flex flex-col gap-3 p-4">
                  {messages.length === 1 && (
                    <img src={hostedImageUrl(irisPortrait.url)} alt="Iris · H&A Tours EE travel concierge" width={640} height={640} className="block w-auto h-auto max-w-[190px] sm:max-w-[260px] max-h-[22dvh] sm:max-h-[45dvh] [@media(max-height:559px)]:hidden object-contain mx-auto rounded-md" decoding="async" />
                  )}
                  {messages.map((m, i) => (
                    <Message key={i} from={m.role}>
                      <MessageContent className="group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground break-words">
                        {m.error ? (
                          <span role="alert" className="block space-y-2">
                            <span className="block">{m.content}</span>
                            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-primary underline">
                              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp +30 694 939 3700
                            </a>
                          </span>
                        ) : m.content ? <MessageResponse isAnimating={loading && i === messages.length - 1}>{m.content}</MessageResponse> : (loading && i === messages.length - 1 ? <Shimmer>Iris…</Shimmer> : "")}
                      </MessageContent>
                      {m.role === "user" && (
                        <button type="button" onClick={() => deleteMessage(i)} disabled={loading} aria-label={t("chat.deleteMessage")} title={t("chat.deleteMessage")} className="self-end -mt-1 p-1 rounded text-muted-foreground hover:text-destructive disabled:opacity-40">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </Message>
                  ))}
                </div>
                </div>

                {/* Booking */}
                <div className="px-3 pb-2 flex shrink-0">
                  <Button variant="outline" size="sm"
                    onClick={() => setShowBooking(true)}
                    className="text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-full bg-primary/15 border border-primary/40 text-primary hover:bg-primary/25 transition-colors"
                  >
                    {t("chat.quickBooking")}
                  </Button>
                </div>

                {/* Input */}
                <PromptInput onSubmit={() => sendMessage(input)} maxFiles={0} className="p-3 border-t border-border shrink-0 [&>div]:flex-col [&>div]:bg-background">
                  <PromptInputTextarea
                    rows={2}
                    aria-label={t("chat.placeholder")}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={t("chat.placeholder")}
                    disabled={loading}
                    className="w-full min-h-[48px] max-h-[96px] min-w-0 text-sm disabled:opacity-50"
                  />
                  <PromptInputFooter className="justify-end">
                  <PromptInputSubmit
                    aria-label={t("chat.send")}
                    status={loading ? "submitted" : "ready"}
                    disabled={loading || !input.trim()}
                    className="h-8 w-8 shrink-0 bg-primary text-primary-foreground hover:bg-primary/80 disabled:opacity-40"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </PromptInputSubmit>
                  </PromptInputFooter>
                </PromptInput>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </>
  );
};

export default ChatBot;
