import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import {transpileModule, ModuleKind, ScriptTarget} from 'typescript';
import {z} from 'zod';
import i18n from '@/i18n';
import en from '@/i18n/locales/en';
import ChatBot from '@/components/ChatBot';
import * as leads from '@/lib/leadCapture';
import {readChatBooking} from '@/lib/irisBooking';
import {bookingNoticeCopy, bookingNoticeLanguages} from '@/lib/bookingNotice';
import {LEGACY_PROMPT, SYSTEM_PROMPT} from '../../supabase/functions/chat/concierge-prompt';

const NOW = new Date('2026-12-05T11:00:00Z'); // 13:00 in Athens
const details = {service: 'airport_to_athens', vehicle: 'vito', name: 'Alex Example', email: 'alex@example.com', phone: '+306901234567', pickup: 'Athens International Airport (ATH)', dropoff: 'Example Hotel, Syntagma', date: '2026-12-10', time: '01:00', passengers: 6, luggage: 5, flight: 'A3 601', child: 1, back: 0, booster: 2, notes: 'Late arrival'};
const reply = (booking: unknown) => `I am sending your request to the team now.\n[BOOKING:${JSON.stringify(booking)}]`;

afterEach(() => {cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals();});

describe('Iris hand-over line', () => {
  it('reads a complete request and hides the line from the customer', () => {
    expect(readChatBooking(reply(details))).toEqual({text: 'I am sending your request to the team now.', booking: details});
    expect(readChatBooking('Sending.\n[BOOKING:{"service":"airpo').text).toBe('Sending.');
    expect(readChatBooking('Which date?')).toEqual({text: 'Which date?'});
  });
  it.each([['name', ''], ['email', 'alex@'], ['phone', '12'], ['date', '2026-02-30'], ['time', '25:00'], ['pickup', ''], ['dropoff', ''], ['service', 'island_hop'], ['passengers', 8]])('refuses a request with a missing or invalid %s', (field, value) => {
    const result = readChatBooking(reply({...details, [field]: value}));
    expect(result.booking).toBeUndefined(); expect(result.invalid).toBe(true);
  });
  it('treats a broken finished line as not sendable', () => expect(readChatBooking('Sending.\n[BOOKING:{oops}]').invalid).toBe(true));
});

describe('Iris sends a free-text booking request', () => {
  const stream = (text: string) => new Response(new ReadableStream({start(controller) {
    controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({choices: [{delta: {content: text}}]})}\n\ndata: [DONE]\n\n`)); controller.close();
  }}));
  async function chat(answers: string[], sent: boolean) {
    vi.useFakeTimers({toFake: ['Date']}); vi.setSystemTime(NOW);
    const capture = vi.spyOn(leads, 'captureLead').mockResolvedValue(sent);
    const bodies: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {bodies.push(String(init.body)); return stream(answers.shift()!);}));
    await i18n.changeLanguage('en');
    render(<ChatBot initiallyOpen />);
    const say = async (text: string) => {
      const box = await screen.findByLabelText(en.chat.placeholder);
      await waitFor(() => expect((box as HTMLTextAreaElement).disabled).toBe(false));
      fireEvent.change(box, {target: {value: text}});
      fireEvent.click(screen.getByRole('button', {name: en.chat.send}));
    };
    return {capture, bodies, say};
  }
  const requests = (capture: {mock: {calls: unknown[][]}}) => capture.mock.calls.map(call => call[0] as Record<string, unknown>).filter(lead => lead.type === 'booking_request');

  it('submits every detail with a reference and shows that reference', async () => {
    const {capture, bodies, say} = await chat([reply(details), 'You are welcome.\n' + reply(details).split('\n')[1]], true);
    await say('Please book it');
    await waitFor(() => expect(requests(capture)).toHaveLength(1));
    const sent = requests(capture)[0];
    expect(sent).toMatchObject({route: 'Airport to Athens', service: en.calc.services.airport_to_athens, vehicle: 'Vito VIP', name: 'Alex Example', email: 'alex@example.com', phone: '+306901234567', pickup: details.pickup, dropoff: details.dropoff, travelDate: '2026-12-10', travelTime: '01:00', passengers: '6', luggage: 5, flight: 'A3 601', childSeatChild: 1, childSeatBack: 0, childSeatBooster: 2, notes: 'Late arrival', totalPrice: '€120', language: 'en'});
    expect(sent.reference).toMatch(/^HA-\d{6}-[0-9A-Z]{4}$/);
    expect(await screen.findByText(new RegExp(bookingNoticeCopy('en').received.slice(0, 50)))).toBeTruthy();
    expect(await screen.findByText(new RegExp(`Your reference: ${sent.reference}`))).toBeTruthy();
    expect(document.body.textContent).not.toContain('[BOOKING');
    // The same details are never sent twice, and Iris is told the real outcome.
    await say('Thank you');
    await screen.findByText('You are welcome.');
    expect(requests(capture)).toHaveLength(1);
    expect(bodies[1]).toContain(`[Booking request: received, reference ${sent.reference}]`);
  });
  it('apologises and does not say received when sending fails', async () => {
    const {capture, bodies, say} = await chat([reply(details), 'Sorry.'], false);
    await say('Please book it');
    expect(await screen.findByText(/Sorry, something went wrong\. Please contact us on WhatsApp: .\+30 694 939 3700/)).toBeTruthy();
    expect(requests(capture)).toHaveLength(1);
    expect(screen.queryByText(/has been received/)).toBeNull();
    await say('ok');
    await screen.findByText('Sorry.');
    expect(bodies[1]).toContain('[Booking request: sending failed]');
  });
  it('sends nothing for a pickup less than 24 hours away', async () => {
    const {capture, say} = await chat([reply({...details, date: '2026-12-06', time: '12:59'})], true);
    await say('Please book it');
    expect(await screen.findByText(new RegExp('For bookings within the next 24 hours'))).toBeTruthy();
    expect(requests(capture)).toHaveLength(0);
  });
  it('sends nothing and apologises when a required detail is missing', async () => {
    const {capture, say} = await chat([reply({...details, email: ''})], true);
    await say('Please book it');
    expect(await screen.findByText(/Sorry, something went wrong/)).toBeTruthy();
    expect(requests(capture)).toHaveLength(0);
  });
});

describe('Iris booking wording and instructions', () => {
  it('has the failure message in all eight languages with the WhatsApp number', () => {
    expect(bookingNoticeLanguages).toHaveLength(8);
    expect(bookingNoticeCopy('en').failed.replace(/[\u2066\u2069]/g, '')).toBe('Sorry, something went wrong. Please contact us on WhatsApp: +30 694 939 3700');
    for (const language of bookingNoticeLanguages) {
      expect(bookingNoticeCopy(language).failed).toContain('+30 694 939 3700');
      if (language !== 'en') expect(bookingNoticeCopy(language).failed).not.toContain('Sorry');
    }
  });
  it('keeps the hand-over away from pages that cannot send it', () => {
    expect(LEGACY_PROMPT).not.toContain('[BOOKING:');
    expect(LEGACY_PROMPT).toContain('Never say that a request was sent or received');
    expect(LEGACY_PROMPT).toContain("at least 24 hours' notice");
    expect(readFileSync('supabase/functions/chat/index.ts', 'utf8')).toContain('handover === true ? SYSTEM_PROMPT : LEGACY_PROMPT');
    expect(readFileSync('src/components/ChatBot.tsx', 'utf8')).toContain('handover: true');
  });
  it('tells Iris to collect the required details, hand over, and never claim an unsent request', () => {
    for (const text of ['[BOOKING:{"service":', 'full name, email, phone number', 'pickup place, drop-off place, pickup date, pickup time', 'ask for all the missing ones', 'never write or invent a booking reference', '[Booking request: sending failed]', 'Sorry, something went wrong. Please contact us on WhatsApp: +30 694 939 3700', 'Without such a tag, never say a request was received', 'never hand over a pickup less than 24 hours away']) expect(SYSTEM_PROMPT).toContain(text);
  });
});

describe('Iris booking notification email', () => {
  function emailHandler(replies: number[]) {
    let handler: (request: Request) => Promise<Response>;
    const insert = vi.fn().mockResolvedValue({error: null});
    const send = vi.fn(async () => new Response('{"id":"test-email"}', {status: replies.shift() ?? 200}));
    const source = readFileSync('supabase/functions/send-lead-email/index.ts', 'utf8').replace(/^import .*;\n/gm, '');
    const code = transpileModule(source, {compilerOptions: {module: ModuleKind.None, target: ScriptTarget.ES2022}}).outputText;
    new Function('z', 'corsHeaders', 'createClient', 'Deno', 'fetch', code)(z, {}, () => ({from: () => ({insert})}), {env: {get: () => 'test-only'}, serve: (fn: typeof handler) => {handler = fn;}}, send);
    return {handler: handler!, insert, send};
  }
  const lead = {type: 'booking_request', reference: 'HA-261205-AB12', route: 'Airport to Athens', name: 'Alex Example', email: 'alex@example.com', phone: '+306901234567', service: 'Airport to Athens', vehicle: 'Vito VIP', totalPrice: '€120', pickup: 'Athens International Airport (ATH)', dropoff: 'Example Hotel', travelDate: '2099-12-12', travelTime: '01:00', passengers: '6', luggage: 5, childSeatChild: 1, childSeatBack: 0, childSeatBooster: 2, flight: 'A3 601', notes: 'Late arrival', pageUrl: 'https://example.com/', language: 'en'};
  const post = (body: unknown) => new Request('https://example.com/', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  const mail = (send: {mock: {calls: unknown[][]}}, index = 0) => JSON.parse((send.mock.calls[index][1] as {body: string}).body);

  it('emails both inboxes with the reference, the form subject and every detail', async () => {
    const {handler, insert, send} = emailHandler([200]);
    expect(await (await handler(post(lead))).json()).toMatchObject({saved: true, emailSent: true, reference: 'HA-261205-AB12', recipients: ['haviptransfers@gmail.com', 'info@haviptransfers.gr']});
    const outgoing = mail(send);
    expect(outgoing.to).toEqual(['haviptransfers@gmail.com', 'info@haviptransfers.gr']);
    expect(outgoing.subject).toBe('New booking request HA-261205-AB12 – Airport to Athens');
    expect(outgoing.reply_to).toBe('alex@example.com');
    for (const line of ['Booking reference: HA-261205-AB12', 'Name: Alex Example', 'Telephone (WhatsApp & Viber): +306901234567', 'Email: alex@example.com', 'Service: Airport to Athens', 'Vehicle: Vito VIP', 'Pickup: Athens International Airport (ATH)', 'Destination: Example Hotel', 'Flight number or Ship name: A3 601', 'Date: 2099-12-12', 'Time: 01:00', 'Passengers: 6', 'Child seat (1–4 years): 1', 'Booster seat (6–12 years): 2', 'Luggage: 5', 'Night Rate: Yes', 'Total Price: €120', 'Additional information: Late arrival', 'Language: en']) expect(outgoing.text).toContain(line);
    expect(outgoing.html).toContain('HA-261205-AB12');
    expect(insert.mock.calls[0][0]).toMatchObject({quoted_price: 120, night_rate: true});
    expect(insert.mock.calls[0][0].notes).toContain('Booking reference: HA-261205-AB12');
  });
  it('still reaches the owner inbox when the pair of inboxes is refused', async () => {
    const {handler, send} = emailHandler([403, 200]);
    expect(await (await handler(post(lead))).json()).toMatchObject({emailSent: true, recipients: ['haviptransfers@gmail.com']});
    expect(mail(send, 1).to).toEqual(['haviptransfers@gmail.com']);
  });
  it('reports a failed email so Iris cannot say the request was received', async () => {
    const {handler} = emailHandler([403, 500]);
    expect(await (await handler(post(lead))).json()).toMatchObject({saved: true, emailSent: false});
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({saved: true, emailSent: false}))));
    expect(await leads.captureLead(lead as leads.BookingRequest)).toBe(false);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({saved: true, emailSent: true}))));
    expect(await leads.captureLead(lead as leads.BookingRequest)).toBe(true);
  });
  it('creates a reference for a request that arrives without one', async () => {
    const {handler, send} = emailHandler([200]);
    const {reference: _unused, ...older} = lead;
    expect((await (await handler(post(older))).json()).reference).toMatch(/^HA-\d{6}-[0-9A-Z]{4}$/);
    expect(mail(send).subject).toMatch(/^New booking request HA-\d{6}-[0-9A-Z]{4} – Airport to Athens$/);
  });
});
