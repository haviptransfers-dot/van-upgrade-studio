import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {createInstance} from 'i18next';
import {I18nextProvider} from 'react-i18next';
import {readFileSync} from 'node:fs';
import {transpileModule, ModuleKind, ScriptTarget} from 'typescript';
import {z} from 'zod';
import TransferBookingForm from '@/components/TransferBookingForm';
import ChatBot from '@/components/ChatBot';
import * as booking from '@/lib/transferBooking';
import * as leads from '@/lib/leadCapture';
import {athensPickupTime, bookingNoticeCopy, bookingTooSoon} from '@/lib/bookingNotice';
import {SYSTEM_PROMPT} from '../../supabase/functions/chat/concierge-prompt';
import en from '@/i18n/locales/en';

const languages = ['en', 'el', 'de', 'fr', 'it', 'es', 'he', 'ar'] as const;
// 5 December 2026, 13:00 in Athens (UTC+2 in winter).
const NOW = Date.UTC(2026, 11, 5, 11, 0);
afterEach(() => {cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers();});
async function withLanguage(language: string, node: React.ReactNode) {
  const i18n = createInstance();
  const translation = language === 'en' ? en : (await import(`../i18n/locales/${language}.ts`)).default;
  await i18n.init({lng: language, resources: {[language]: {translation}}, interpolation: {escapeValue: false}});
  render(<I18nextProvider i18n={i18n}>{node}</I18nextProvider>);
}
const set = (id: string, value: string) => {
  const input = document.getElementById(`booking-${id}`);
  if (!input) throw new Error(`Missing input: ${id}`);
  fireEvent.change(input, {target: {value}});
};
function pickDay(day: string) {
  fireEvent.click(document.getElementById('booking-date')!);
  fireEvent.click(screen.getByRole('gridcell', {name: day}));
}

describe('24-hour minimum notice, Athens time', () => {
  it('reads pickup times as Athens local time in winter and summer', () => {
    expect(athensPickupTime('2026-12-06', '13:00')).toBe(Date.UTC(2026, 11, 6, 11, 0));
    expect(athensPickupTime('2026-07-06', '13:00')).toBe(Date.UTC(2026, 6, 6, 10, 0));
    expect(athensPickupTime('2026-02-31x', '13:00')).toBeNaN();
  });
  it('refuses pickups under 24 hours away and accepts exactly 24 hours', () => {
    expect(bookingTooSoon('2026-12-06', '12:59', NOW)).toBe(true);
    expect(bookingTooSoon('2026-12-06', '13:00', NOW)).toBe(false);
    expect(bookingTooSoon('2026-12-05', '23:30', NOW)).toBe(true);
    expect(bookingTooSoon('2026-12-04', '10:00', NOW)).toBe(true);
  });
  it('warns on a date alone only when the whole day is too soon', () => {
    expect(bookingTooSoon('2026-12-05', '', NOW)).toBe(true);
    expect(bookingTooSoon('2026-12-06', '', NOW)).toBe(false);
    expect(bookingTooSoon('', '10:00', NOW)).toBe(false);
  });
  it('is enforced by the booking rules as well as the screen', () => {
    vi.useFakeTimers({toFake: ['Date']}); vi.setSystemTime(NOW);
    const base = {service: 'airport_to_athens', passengers: 2, night: false, name: 'Alex Example', email: 'alex@example.com', phone: '+306901234567', dropoff: 'Example Hotel', flight: 'EX1', requests: '', seats: [], luggage: 0, luggageCabin: 0, luggageMedium: 0, luggageLarge: 0};
    expect(booking.transferBookingSchema.safeParse({...base, date: '2026-12-06', time: '12:59'}).success).toBe(false);
    expect(booking.transferBookingSchema.safeParse({...base, date: '2026-12-06', time: '13:00'}).success).toBe(true);
  });
  it('writes the owner\'s English texts exactly', () => {
    expect(bookingNoticeCopy('en').tooSoon.replace(/[\u2066\u2069]/g, '')).toBe('For bookings within the next 24 hours, please contact us on WhatsApp: +30 694 939 3700');
    expect(bookingNoticeCopy('en').received).toBe('Thank you! Your booking request has been received. We will check availability and confirm by email or WhatsApp shortly. Your booking is confirmed only after our confirmation.');
  });
  it.each(languages)('has its own translated texts in %s', language => {
    const text = bookingNoticeCopy(language);
    expect(text.tooSoon).toContain('24'); expect(text.tooSoon).toContain('WhatsApp'); expect(text.tooSoon).toContain('+30 694 939 3700');
    expect(text.received).toContain('WhatsApp');
    if (language !== 'en') {expect(text.tooSoon).not.toBe(bookingNoticeCopy('en').tooSoon); expect(text.received).not.toBe(bookingNoticeCopy('en').received);}
  });
});

describe('booking form', () => {
  it.each(languages)('shows the WhatsApp message as soon as a time under 24 hours is picked and sends nothing (%s)', async language => {
    vi.useFakeTimers({toFake: ['Date']}); vi.setSystemTime(NOW);
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await withLanguage(language, <TransferBookingForm />);
    expect(document.getElementById('booking-notice')).toBeNull();
    pickDay('6');
    expect(document.getElementById('booking-notice')).toBeNull();
    set('time', '12:55');
    const notice = document.getElementById('booking-notice')!;
    expect(notice.textContent).toContain(bookingNoticeCopy(language).tooSoon);
    expect(notice.querySelector('a')?.getAttribute('href')).toBe('https://wa.me/306949393700');
    for (const [id, value] of Object.entries({name: 'Date Test', email: 'date@example.com', phone: '6901234567', flight: 'A3 601', dropoff: 'Athens Hotel'})) set(id, value);
    fireEvent.submit(document.querySelector('form[name="booking"]')!);
    await Promise.resolve();
    expect(send).not.toHaveBeenCalled();
    expect(document.querySelector('form[name="booking"]')).not.toBeNull();
  });
  it.each(languages)('accepts 24 hours ahead and shows the request wording with the reference (%s)', async language => {
    vi.useFakeTimers({toFake: ['Date']}); vi.setSystemTime(NOW);
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await withLanguage(language, <TransferBookingForm />);
    pickDay('6');
    for (const [id, value] of Object.entries({time: '13:00', name: 'Date Test', email: 'date@example.com', phone: '6901234567', flight: 'A3 601', dropoff: 'Athens Hotel'})) set(id, value);
    expect(document.getElementById('booking-notice')).toBeNull();
    fireEvent.submit(document.querySelector('form[name="booking"]')!);
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    const body = send.mock.calls[0][0];
    expect(body.get('subject')).toMatch(/^New booking request HA-/);
    const status = await screen.findByRole('status');
    expect(status.textContent).toContain(bookingNoticeCopy(language).received);
    expect(status.textContent).toContain(body.get('booking-reference'));
  });
  it('shows the message for a same-day date before any time is chosen', async () => {
    vi.useFakeTimers({toFake: ['Date']}); vi.setSystemTime(NOW);
    await withLanguage('en', <TransferBookingForm />);
    pickDay('5');
    expect(document.getElementById('booking-notice')).not.toBeNull();
  });
});

describe('Iris quick booking', () => {
  async function openQuickBooking() {
    await withLanguage('en', <ChatBot initiallyOpen />);
    fireEvent.click(await screen.findByRole('button', {name: en.chat.quickBooking}));
    fireEvent.change(screen.getByLabelText(en.chat.bookingName), {target: {value: 'Alex Example'}});
    fireEvent.change(screen.getByLabelText(en.chat.bookingEmail), {target: {value: 'alex@example.com'}});
    fireEvent.change(screen.getByLabelText(en.chat.bookingPhonePlaceholder), {target: {value: '+306901234567'}});
    fireEvent.change(screen.getAllByRole('combobox')[0], {target: {value: 'airport_to_athens'}});
    fireEvent.change(screen.getByLabelText(en.chat.bookingPickup), {target: {value: 'Athens Airport'}});
    fireEvent.change(screen.getByLabelText(en.chat.bookingDropoff), {target: {value: 'Example Hotel'}});
    fireEvent.change(screen.getByLabelText(en.chat.bookingDate), {target: {value: '2026-12-06'}});
  }
  it('shows the WhatsApp message and sends nothing under 24 hours', async () => {
    vi.useFakeTimers({toFake: ['Date']}); vi.setSystemTime(NOW);
    const capture = vi.spyOn(leads, 'captureLead').mockResolvedValue(true);
    const open = vi.fn(); vi.stubGlobal('open', open);
    await openQuickBooking();
    fireEvent.change(screen.getByLabelText(en.chat.bookingTime), {target: {value: '12:55'}});
    const notice = screen.getByTestId('iris-notice');
    expect(notice.textContent).toContain(bookingNoticeCopy('en').tooSoon);
    expect(notice.querySelector('a')?.getAttribute('href')).toBe('https://wa.me/306949393700');
    fireEvent.click(screen.getByRole('button', {name: 'WhatsApp'}));
    fireEvent.submit(document.querySelector('form')!);
    await Promise.resolve();
    expect(capture).not.toHaveBeenCalled(); expect(open).not.toHaveBeenCalled();
  });
  it('confirms a received request, never a confirmed booking', async () => {
    vi.useFakeTimers({toFake: ['Date']}); vi.setSystemTime(NOW);
    const capture = vi.spyOn(leads, 'captureLead').mockResolvedValue(true);
    vi.stubGlobal('open', vi.fn());
    await openQuickBooking();
    fireEvent.change(screen.getByLabelText(en.chat.bookingTime), {target: {value: '13:00'}});
    expect(screen.queryByTestId('iris-notice')).toBeNull();
    fireEvent.click(screen.getByRole('button', {name: 'WhatsApp'}));
    await waitFor(() => expect(capture).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(new RegExp(bookingNoticeCopy('en').received.slice(0, 50)))).toBeTruthy();
  });
  it('apologises and never says received when the request did not reach the business', async () => {
    vi.useFakeTimers({toFake: ['Date']}); vi.setSystemTime(NOW);
    vi.spyOn(leads, 'captureLead').mockResolvedValue(false);
    vi.stubGlobal('open', vi.fn());
    await openQuickBooking();
    fireEvent.change(screen.getByLabelText(en.chat.bookingTime), {target: {value: '13:00'}});
    fireEvent.click(screen.getByRole('button', {name: 'WhatsApp'}));
    expect(await screen.findByText(/Sorry, something went wrong\. Please contact us on WhatsApp: .\+30 694 939 3700/)).toBeTruthy();
    expect(screen.queryByText(/has been received/)).toBeNull();
  });
});

describe('Iris instructions and notification email', () => {
  it('tells Iris the notice rule, the WhatsApp message and the request wording', () => {
    expect(SYSTEM_PROMPT).toContain("at least 24 hours' notice");
    expect(SYSTEM_PROMPT).toContain('Europe/Athens');
    expect(SYSTEM_PROMPT).toContain('For bookings within the next 24 hours, please contact us on WhatsApp: +30 694 939 3700');
    expect(SYSTEM_PROMPT).toContain('https://wa.me/306949393700');
    expect(SYSTEM_PROMPT).toContain('Your booking is confirmed only after our confirmation.');
    expect(SYSTEM_PROMPT).toContain('never a confirmed booking');
    expect(readFileSync('supabase/functions/chat/index.ts', 'utf8')).toContain('Current date and time in Athens');
  });
  function emailHandler() {
    let handler: (request: Request) => Promise<Response>;
    const insert = vi.fn().mockResolvedValue({error: null});
    const send = vi.fn().mockResolvedValue(new Response('{"id":"test-email"}', {status: 200}));
    const source = readFileSync('supabase/functions/send-lead-email/index.ts', 'utf8').replace(/^import .*;\n/gm, '');
    const code = transpileModule(source, {compilerOptions: {module: ModuleKind.None, target: ScriptTarget.ES2022}}).outputText;
    new Function('z', 'corsHeaders', 'createClient', 'Deno', 'fetch', code)(z, {}, () => ({from: () => ({insert})}), {env: {get: () => 'test-only'}, serve: (fn: typeof handler) => {handler = fn;}}, send);
    return {handler: handler!, insert, send};
  }
  const lead = {type: 'booking_request', name: 'Alex Example', email: 'alex@example.com', phone: '+306901234567', service: 'Airport to Athens', pickup: 'Athens Airport', dropoff: 'Example Hotel', travelDate: '2026-12-06', passengers: '2', pageUrl: 'https://example.com/', language: 'en'};
  const post = (body: unknown) => new Request('https://example.com/', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  it('neither stores nor emails an Iris booking under 24 hours', async () => {
    vi.useFakeTimers({toFake: ['Date']}); vi.setSystemTime(NOW);
    const {handler, insert, send} = emailHandler();
    expect((await handler(post({...lead, travelTime: '12:59'}))).status).toBe(400);
    expect(insert).not.toHaveBeenCalled(); expect(send).not.toHaveBeenCalled();
  });
  it('emails a request 24 hours ahead with the "New booking request" subject', async () => {
    vi.useFakeTimers({toFake: ['Date']}); vi.setSystemTime(NOW);
    const {handler, send} = emailHandler();
    expect((await handler(post({...lead, travelTime: '13:00'}))).status).toBe(200);
    expect(JSON.parse(send.mock.calls[0][1].body).subject).toMatch(/^New booking request HA-\d{6}-[0-9A-Z]{4} – Airport to Athens$/);
  });
});
