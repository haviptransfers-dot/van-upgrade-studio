import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MAX_PASSENGERS } from "@/lib/languagePaths";
import { bookingReadyMessage } from "@/lib/bookingReadyMessage";
import { AnimatePresence, motion } from "framer-motion";
import { X, Send, Loader2, MessageCircle, Trash2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { captureLead } from "@/lib/leadCapture";
import { validateContact, type ContactErrors } from "@/lib/contactValidation";
import { formatCountdown } from "@/lib/formatCountdown";
import { trackRateLimitWhatsAppClick } from "@/lib/quoteClickTracking";
import irisAvatar from "@/assets/iris-face.webp.asset.json";
import irisPortrait from "@/assets/iris-concierge.webp.asset.json";
import { hostedImageUrl } from "@/lib/mediaUrl";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputTextarea, PromptInputFooter, PromptInputSubmit } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";

type Msg = { role: "user" | "assistant"; content: string; rateLimitRetry?: number };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
const PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const WHATSAPP_URL = "https://wa.me/306949393700";

// Shown when the chat rate limit (5 questions/hour) is reached: live countdown
// until the next question is allowed, plus a WhatsApp shortcut for instant help.
const RateLimitBubble = ({ retryAfter }: { retryAfter: number }) => {
  const { t } = useTranslation();
  const [left, setLeft] = useState(retryAfter);
  useEffect(() => {
    if (left <= 0) return;
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [left]);
  return (
    <span className="block">
      <span className="block">
        {left > 0 ? t("chat.rateLimited", { time: formatCountdown(left) }) : t("chat.rateLimitedDone")}
      </span>
      <a
        href={WHATSAPP_URL}
        onClick={trackRateLimitWhatsAppClick}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        {t("chat.whatsappCta")}
      </a>
    </span>
  );
};

const ChatBot = ({ initiallyOpen = false }: { initiallyOpen?: boolean }) => {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(initiallyOpen);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showBooking, setShowBooking] = useState(false);

  // Booking form state
  const [booking, setBooking] = useState({
    name: "",
    email: "",
    phone: "",
    service: "",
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
          content: `Iris · ${t("chat.welcome")}`,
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
    setInput("");
  };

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
    const langHint = `[Reply in language code: ${i18n.language}]\n${userMsg.content}`;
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
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (resp.status === 429) {
        let retryAfter = 3600;
        try {
          const body = await resp.json();
          if (typeof body?.retryAfterSeconds === "number" && body.retryAfterSeconds > 0) {
            retryAfter = Math.ceil(body.retryAfterSeconds);
          }
        } catch {
          /* keep default */
        }
        setMessages((prev) => [...prev, { role: "assistant", content: "", rateLimitRetry: retryAfter }]);
        return;
      }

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
                copy[copy.length - 1] = { role: "assistant", content: assistantText };
                return copy;
              });
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }
    } catch (e) {
      console.error(e);
      setMessages((prev) => [...prev, { role: "assistant", content: t("chat.error") }]);
    } finally {
      setLoading(false);
    }
  };

  const quickAction = (key: "airport" | "port" | "sounio" | "payment") => {
    if (key === "payment") {
      setMessages((prev) => [...prev, { role: "assistant", content: t("chat.paymentInfo") }]);
      return;
    }
    const prompts: Record<string, string> = {
      airport: "Tell me about airport transfers (price, what's included, how to book).",
      port: "Tell me about Piraeus port transfers (price, what's included).",
      sounio: "Tell me about Cape Sounion and Athens sights tours.",
    };
    sendMessage(prompts[key]);
  };

  const buildBookingText = () => {
    return (
      `New booking request from H&A Tours EE website:\n\n` +
      `Name: ${booking.name}\n` +
      `Email: ${booking.email}\n` +
      `Phone / WhatsApp: ${booking.phone}\n` +
      `Service: ${booking.service}\n` +
      `Pickup: ${booking.pickup}\n` +
      `Drop-off: ${booking.dropoff}\n` +
      `Date: ${booking.date}\n` +
      `Time: ${booking.time}\n` +
      `Passengers: ${booking.pax}\n` +
      `Flight / Ship #: ${booking.flight}\n` +
      `Notes: ${booking.notes}\n`
    );
  };

  const finishBooking = () => {
    setShowBooking(false);
    captureLead({
      type: "booking_request",
      name: booking.name.trim(),
      email: booking.email.trim(),
      phone: booking.phone.trim(),
      service: booking.service,
      pickup: booking.pickup,
      dropoff: booking.dropoff,
      travelDate: booking.date,
      travelTime: booking.time,
      passengers: booking.pax,
      flight: booking.flight || undefined,
      notes: booking.notes || undefined,
      pageUrl: window.location.href,
      language: i18n.language.split("-")[0],
    });
    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content: bookingReadyMessage(i18n.language, booking.name),
      },
    ]);
  };

  const submitBooking = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!checkContact()) return;
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }
    const subject = `New Booking Request — ${booking.name}`;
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
    const url = `https://wa.me/306949393700?text=${encodeURIComponent(buildBookingText())}`;
    window.open(url, "_blank", "noopener,noreferrer");
    finishBooking();
  };

  return (
    <>
      {/* Floating bubble + label — bottom-right on mobile, top-right on desktop */}
      <div className="fixed bottom-6 left-4 sm:left-auto sm:bottom-24 sm:right-6 z-50 flex items-center gap-2">
        <Button asChild variant="ghost" size="icon">
        <motion.button
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 1, type: "spring", stiffness: 200 }}
          onClick={() => setOpen((o) => !o)}
          aria-label="Open AI assistant"
          className="relative w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-2xl flex items-center justify-center hover:scale-110 transition-transform overflow-hidden ring-2 ring-primary/40"
        >
          <AnimatePresence mode="wait">
            {open ? (
              <motion.div key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} className="absolute inset-0 flex items-center justify-center bg-primary">
                <X className="w-6 h-6" />
              </motion.div>
            ) : (
              <motion.div key="iris" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="absolute inset-0">
                <img src={hostedImageUrl(irisAvatar.url)} alt="Iris · H&A Tours EE" width={160} height={160} className="w-full h-full object-cover" loading="lazy" decoding="async" />
              </motion.div>
            )}
          </AnimatePresence>
          {!open && (
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-primary ring-2 ring-background animate-pulse" />
          )}
        </motion.button>
        </Button>

        <AnimatePresence>
          {!open && (
            <motion.div
              initial={{ opacity: 0, x: -10, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -10, scale: 0.9 }}
              transition={{ delay: 1.4, type: "spring", stiffness: 260 }}
              onClick={() => setOpen(true)}
              className="flex cursor-pointer bg-card border border-primary/40 rounded-full pl-3 pr-4 py-2 shadow-xl items-center gap-2 hover:border-primary hover:scale-105 transition-all"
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
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 22, stiffness: 280 }}
            role="dialog"
            aria-label="Iris · H&A Tours EE"
            className="fixed bottom-24 left-4 right-4 sm:left-auto sm:bottom-40 sm:right-6 sm:w-[400px] z-50 bg-card border border-primary/30 rounded-lg shadow-2xl flex flex-col overflow-hidden max-h-[calc(100dvh-7rem)] sm:max-h-[min(720px,calc(100dvh-11rem))]"
          >
            {/* Header */}
            <div className="bg-card border-b border-primary/20 p-4 flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-full ring-1 ring-primary/30 overflow-hidden flex-shrink-0">
                <img src={hostedImageUrl(irisAvatar.url)} alt="Iris · H&A Tours EE" width={160} height={160} className="w-full h-full object-cover" loading="lazy" decoding="async" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display font-bold text-sm text-foreground">Iris · {t("chat.title")}</p>
                <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{t("chat.subtitle")}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={clearChat} disabled={loading || messages.length <= 1} aria-label={t("chat.newChat")} title={t("chat.newChat")} className="text-muted-foreground hover:text-primary shrink-0 h-8 px-2 gap-1 text-[10px] uppercase tracking-wider">
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden min-[360px]:inline">{t("chat.newChat")}</span>
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close AI assistant" className="text-muted-foreground hover:text-foreground shrink-0">
                <X className="w-4 h-4" />
              </Button>
            </div>

            {showBooking ? (
              <form noValidate onSubmit={submitBooking} className="flex-1 overflow-y-auto p-4 space-y-2 text-sm">
                <p className="font-display font-bold text-base text-primary mb-2">{t("chat.bookingTitle")}</p>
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
                {[
                  { k: "service", req: true },
                  { k: "pickup", req: true },
                  { k: "dropoff", req: true },
                ].map((f) => (
                  <input
                    key={f.k}
                    required={f.req}
                    type="text"
                    placeholder={t(`chat.booking${f.k.charAt(0).toUpperCase() + f.k.slice(1)}`)}
                    value={booking[f.k as keyof typeof booking]}
                    onChange={(e) => setBooking({ ...booking, [f.k]: e.target.value })}
                    className="w-full bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                  />
                ))}
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="date"
                    value={booking.date}
                    onChange={(e) => setBooking({ ...booking, date: e.target.value })}
                    className="bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                  />
                  <input
                    required
                    type="time"
                    value={booking.time}
                    onChange={(e) => setBooking({ ...booking, time: e.target.value })}
                    className="bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="number"
                    min={1}
                    max={MAX_PASSENGERS}
                    placeholder={t("chat.bookingPax")}
                    value={booking.pax}
                    onChange={(e) => setBooking({ ...booking, pax: e.target.value })}
                    className="bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                  />
                  <input
                    type="text"
                    placeholder={t("chat.bookingFlight")}
                    value={booking.flight}
                    onChange={(e) => setBooking({ ...booking, flight: e.target.value })}
                    className="bg-background border border-border rounded px-3 py-2 text-sm focus:border-primary outline-none"
                  />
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
                    <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/80 gap-1.5">
                      <Send className="w-3.5 h-3.5" />
                      {t("chat.bookingSubmit")}
                    </Button>
                    <Button
                      type="button"
                      onClick={sendBookingWhatsapp}
                      className="bg-whatsapp text-whatsapp-foreground hover:bg-whatsapp-hover gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      {t("chat.bookingWhatsapp")}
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
                <Conversation className="min-h-0">
                <ConversationContent className="gap-3">
                  {messages.length === 1 && (
                    <img src={hostedImageUrl(irisPortrait.url)} alt="Iris · H&A Tours EE travel concierge" width={640} height={640} className="w-full max-w-[190px] sm:max-w-[240px] aspect-square object-contain mx-auto rounded-md" decoding="async" />
                  )}
                  {messages.map((m, i) => (
                    <Message key={i} from={m.role}>
                      <MessageContent className="group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground break-words">
                        {m.rateLimitRetry != null ? (
                          <RateLimitBubble retryAfter={m.rateLimitRetry} />
                        ) : (
                          m.content ? <MessageResponse isAnimating={loading && i === messages.length - 1}>{m.content}</MessageResponse> : (loading && i === messages.length - 1 ? <Shimmer>Iris…</Shimmer> : "")
                        )}
                      </MessageContent>
                      {m.role === "user" && (
                        <button type="button" onClick={() => deleteMessage(i)} disabled={loading} aria-label={t("chat.deleteMessage")} title={t("chat.deleteMessage")} className="self-end -mt-1 p-1 rounded text-muted-foreground hover:text-destructive disabled:opacity-40">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </Message>
                  ))}
                </ConversationContent>
                <ConversationScrollButton aria-label={t("chat.title")} />
                </Conversation>

                {/* Quick actions */}
                <div className="px-3 pb-2 flex flex-wrap gap-1.5 shrink-0">
                  <Button variant="outline" size="sm"
                    onClick={() => quickAction("airport")}
                    className="text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-full border border-border text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                  >
                    {t("chat.quickAirport")}
                  </Button>
                  <Button variant="outline" size="sm"
                    onClick={() => quickAction("port")}
                    className="text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-full border border-border text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                  >
                    {t("chat.quickPort")}
                  </Button>
                  <Button variant="outline" size="sm"
                    onClick={() => quickAction("sounio")}
                    className="text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-full border border-border text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                  >
                    {t("chat.quickSounio")}
                  </Button>
                  <Button variant="outline" size="sm"
                    onClick={() => setShowBooking(true)}
                    className="text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-full bg-primary/15 border border-primary/40 text-primary hover:bg-primary/25 transition-colors"
                  >
                    {t("chat.quickBooking")}
                  </Button>
                  <Button variant="outline" size="sm"
                    onClick={() => quickAction("payment")}
                    className="text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-full border border-border text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                  >
                    {t("chat.quickPayment")}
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
      </AnimatePresence>
    </>
  );
};

export default ChatBot;
