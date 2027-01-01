import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import {createInstance} from 'i18next';
import {I18nextProvider} from 'react-i18next';
import {readFileSync} from 'node:fs';
import TransferBookingForm from '@/components/TransferBookingForm';
import * as booking from '@/lib/transferBooking';
import {bookingEndpoints, bookingServices, netlifyBookingBody, piraeusGates, resolveBookingTrip, transferBookingSchema, type BookingService} from '@/lib/transferBooking';
import {bookingGuidedCopy, bookingGuidedLanguages} from '@/data/bookingGuidedCopy';
import {bookingFormCopy} from '@/data/bookingFormCopy';
import en from '@/i18n/locales/en';

const languages = ['en', 'el', 'de', 'es', 'fr', 'it', 'he', 'ar'];
const base = {passengers: 2, night: false, date: '2099-12-12', time: '12:00', name: 'Alex Example', email: 'alex@example.com', phone: '+30 690 123 4567', seats: [], luggage: 2, luggageCabin: 1, luggageMedium: 1, luggageLarge: 0, requests: ''};
const valid = (service: BookingService, extra: Record<string, unknown> = {}) => transferBookingSchema.safeParse({...base, service, ...extra}).success;
afterEach(() => {cleanup(); vi.restoreAllMocks();});

async function renderForm(language = 'en') {
  const i18n = createInstance();
  const translation = language === 'en' ? en : (await import(`../i18n/locales/${language}.ts`)).default;
  await i18n.init({lng: language, resources: {[language]: {translation}}, interpolation: {escapeValue: false}});
  render(<I18nextProvider i18n={i18n}><TransferBookingForm /></I18nextProvider>);
}
const pick = (service: BookingService) => fireEvent.change(document.getElementById('booking-service')!, {target: {value: service}});
const type = (id: string, value: string) => fireEvent.change(document.getElementById(`booking-${id}`)!, {target: {value}});
const contact = () => Object.entries({'date-mobile': '2099-12-12', time: '12:00', name: 'Alex Example', email: 'alex@example.com', phone: '6901234567'}).forEach(([id, value]) => type(id, value));
const submit = () => fireEvent.submit(document.querySelector('form[name="booking"]')!);
const alerts = () => screen.queryAllByRole('alert').map(alert => alert.textContent);
const hidden = (name: string) => (document.querySelector(`[data-transfer-booking] input[type="hidden"][name="${name}"]`) as HTMLInputElement).value;

describe('route-aware endpoints for all 21 services', () => {
  it('maps every service to the owner-specified pick-up and drop-off types', () => {
    const expected: Record<string, {pickup: string[]; dropoff: string[]}> = {
      airport: {pickup: ['airport_to_athens', 'airport_to_port', 'airport_to_lavrio', 'airport_to_rafina'], dropoff: ['athens_to_airport', 'port_to_airport', 'lavrio_to_airport', 'rafina_to_airport']},
      piraeus: {pickup: ['port_to_athens', 'port_to_airport', 'port_to_lavrio'], dropoff: ['athens_to_port', 'airport_to_port', 'lavrio_to_port']},
      rafina: {pickup: ['rafina_to_athens', 'rafina_to_airport'], dropoff: ['athens_to_rafina', 'airport_to_rafina']},
      lavrio: {pickup: ['lavrio_to_athens', 'lavrio_to_port', 'lavrio_to_airport'], dropoff: ['athens_to_lavrio', 'port_to_lavrio', 'airport_to_lavrio']},
      address: {pickup: ['athens_to_airport', 'athens_to_port', 'athens_to_lavrio', 'athens_to_rafina', 'sounio', 'athens_sights', 'nafplio', 'meteora', 'delphi'], dropoff: ['airport_to_athens', 'port_to_athens', 'lavrio_to_athens', 'rafina_to_athens']},
      tourDropoff: {pickup: [], dropoff: ['sounio', 'athens_sights', 'nafplio', 'meteora', 'delphi']},
    };
    expect(bookingServices).toHaveLength(21);
    for (const [endpoint, sides] of Object.entries(expected)) for (const side of ['pickup', 'dropoff'] as const) {
      expect(bookingServices.filter(service => bookingEndpoints(service)[side] === endpoint).sort()).toEqual([...sides[side]].sort());
    }
  });
  it('offers gates E1–E10, E11, E12 and "I don\'t know it yet"', () => expect(piraeusGates).toEqual(['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9', 'E10', 'E11 – Cruise Terminal A (Miaoulis)', 'E12 – Cruise Terminals B & C (Themistokles / Alkimos)', "I don't know it yet"]));
  it('requires a flight number on airport routes unless the customer does not know it yet', () => {
    expect(valid('airport_to_athens', {dropoff: 'Example Hotel'})).toBe(false);
    expect(valid('airport_to_athens', {dropoff: 'Example Hotel', flight: 'A3 601'})).toBe(true);
    expect(valid('airport_to_athens', {dropoff: 'Example Hotel', flightUnknown: true})).toBe(true);
  });
  it('rejects a vague hotel/address such as "Ath" and accepts four characters', () => {
    expect(valid('airport_to_athens', {flight: 'A3 601', dropoff: 'Ath'})).toBe(false);
    expect(valid('airport_to_athens', {flight: 'A3 601', dropoff: ' Ath '})).toBe(false);
    expect(valid('airport_to_athens', {flight: 'A3 601', dropoff: 'Athe'})).toBe(true);
    expect(valid('port_to_athens', {piraeusType: 'address', pickup: 'Pir', dropoff: 'Example Hotel'})).toBe(false);
  });
  it('requires ship name and gate for a Piraeus ship, or a full address for a Piraeus hotel', () => {
    expect(valid('port_to_airport', {flight: 'A3 601'})).toBe(false);
    expect(valid('port_to_airport', {flight: 'A3 601', ship: 'Viking Neptune'})).toBe(false);
    expect(valid('port_to_airport', {flight: 'A3 601', ship: 'Viking Neptune', gate: 'E5'})).toBe(true);
    expect(valid('port_to_airport', {flight: 'A3 601', shipUnknown: true, gate: "I don't know it yet"})).toBe(true);
    expect(valid('port_to_airport', {flight: 'A3 601', ship: 'Viking Neptune', gate: 'E13'})).toBe(false);
    expect(valid('port_to_airport', {flight: 'A3 601', piraeusType: 'address', pickup: 'Piraeus Dream Hotel'})).toBe(true);
  });
  it('keeps tour drop-off optional and defaults it to "Same as pick-up"', () => {
    expect(valid('athens_sights', {pickup: 'Example Hotel'})).toBe(true);
    expect(valid('athens_sights', {pickup: 'Ath'})).toBe(false);
    const trip = resolveBookingTrip({service: 'athens_sights', pickup: 'Example Hotel', flight: 'A3 601', ship: 'Stale', gate: 'E1'});
    expect(trip).toMatchObject({pickupAddress: 'Example Hotel', dropoffAddress: 'Same as pick-up', flightNumber: '', shipName: '', piraeusGate: '', piraeusLocationType: '', flightShip: ''});
  });
  it('sends clear English values for a hub-to-hub route', () => {
    const body = netlifyBookingBody({...base, service: 'port_to_airport', ship: 'Viking Neptune', gate: 'E11 – Cruise Terminal A (Miaoulis)', flight: 'A3 601'}, 'HA-261223-ABCD', 'Piraeus to Airport', 'en');
    expect(Object.fromEntries(body)).toMatchObject({
      subject: 'New booking request HA-261223-ABCD – Piraeus to Airport', 'pickup-address': 'Piraeus Port – Viking Neptune – Gate E11 – Cruise Terminal A (Miaoulis)', 'dropoff-address': 'Athens International Airport (ATH)',
      'flight-ship': 'Flight: A3 601 | Ship: Viking Neptune (Gate E11 – Cruise Terminal A)', 'piraeus-location-type': 'ship', 'piraeus-gate': 'E11 – Cruise Terminal A (Miaoulis)', 'flight-number': 'A3 601', 'ship-name': 'Viking Neptune', 'no-whatsapp': 'No',
    });
    const details = body.get('booking-details') ?? '';
    for (const line of ['WhatsApp available: Yes', 'Flight number: A3 601', 'Ship name: Viking Neptune', 'Piraeus gate: E11 – Cruise Terminal A (Miaoulis)', 'Pickup: Piraeus Port', 'Destination: Athens International Airport (ATH)', 'Flight number or Ship name: Flight: A3 601 | Ship', 'Booking reference: HA-261223-ABCD', 'Service: Piraeus to Airport', 'Vehicle: Vito VIP', 'Date: 2099-12-12', 'Time: 12:00', 'Passengers: 2', 'Child seats: 0', 'Luggage: 1 cabin, 1 medium, 0 large (2 total)', 'Night Rate: No', 'Total Price: €100', 'Additional information:', 'Language: en']) expect(details).toContain(line);
    expect(details).not.toMatch(/\n\n\n/);
  });
  it('submits "I don\'t know it yet" for unknown flight, ship and Rafina/Lavrio ship', () => {
    const body = netlifyBookingBody({...base, service: 'airport_to_port', flightUnknown: true, shipUnknown: true, gate: "I don't know it yet", noWhatsapp: true}, 'HA-261223-ABCD', 'Airport to Piraeus', 'en');
    expect(body.get('flight-number')).toBe("I don't know it yet"); expect(body.get('ship-name')).toBe("I don't know it yet"); expect(body.get('piraeus-gate')).toBe("I don't know it yet");
    expect(body.get('no-whatsapp')).toBe('Yes'); expect(body.get('booking-details')).toContain('WhatsApp available: No – customer checked "I don\'t have WhatsApp"');
    expect(netlifyBookingBody({...base, service: 'rafina_to_airport', portUnknown: true, flight: 'A3 601'}, 'HA-261223-ABCD', 'Rafina to Airport', 'en').get('pickup-address')).toBe("Rafina Port – Ship: I don't know it yet");
    expect(netlifyBookingBody({...base, service: 'lavrio_to_athens', portUnknown: true, dropoff: 'Example Hotel'}, 'HA-261223-ABCD', 'Lavrio to Athens', 'en').get('pickup-address')).toBe("Lavrio Port – Ship: I don't know it yet");
  });
});

describe('guided booking form', () => {
  it('Piraeus to Airport: asks ship, gate and flight, blocks empty fields, and accepts "I don\'t know it yet"', async () => {
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await renderForm();
    pick('port_to_airport'); contact();
    expect(screen.getByRole('button', {name: 'Ship / Cruise / Ferry'}).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', {name: 'Hotel or address in Piraeus'})).toBeTruthy();
    const options = Array.from(document.querySelectorAll('#booking-gate option')).map(option => option.textContent);
    expect(options).toEqual(['Select gate (E1–E12)', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9', 'E10', 'E11 – Cruise Terminal A (Miaoulis)', 'E12 – Cruise Terminals B & C (Themistokles / Alkimos)', "I don't know it yet"]);
    submit();
    expect(send).not.toHaveBeenCalled();
    const copy = bookingGuidedCopy('en');
    expect(alerts()).toEqual([copy.errShip, copy.errGate, copy.errFlight]);
    expect(document.activeElement?.id).toBe('booking-ship');
    fireEvent.click(screen.getByLabelText("I don't know the ship name yet"));
    fireEvent.click(screen.getByLabelText("I don't know my flight number yet"));
    type('gate', "I don't know it yet");
    expect(alerts()).toEqual([]);
    expect((document.getElementById('booking-flight') as HTMLInputElement).disabled).toBe(true);
    submit();
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    const body = send.mock.calls[0][0];
    expect(body.get('flight-number')).toBe("I don't know it yet"); expect(body.get('ship-name')).toBe("I don't know it yet"); expect(body.get('piraeus-gate')).toBe("I don't know it yet");
    expect(body.get('piraeus-location-type')).toBe('ship'); expect(body.get('dropoff-address')).toBe('Athens International Airport (ATH)');
  });
  it('Piraeus hotel/address hides ship and gate and requires a full address', async () => {
    await renderForm();
    pick('port_to_athens');
    fireEvent.click(screen.getByRole('button', {name: 'Hotel or address in Piraeus'}));
    expect(document.getElementById('booking-ship')).toBeNull(); expect(document.getElementById('booking-gate')).toBeNull();
    expect(screen.getByLabelText('Pick-up hotel or full address in Piraeus *').getAttribute('placeholder')).toBe('Hotel name or street, number, Piraeus, Greece');
    expect(hidden('piraeus-location-type')).toBe('address');
  });
  it('Airport to Athens: fills the airport pick-up, requires a flight number and rejects "Ath"', async () => {
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await renderForm();
    contact();
    expect(hidden('pickup-address')).toBe('Athens International Airport (ATH)');
    expect(document.getElementById('booking-pickup')).toBeNull();
    expect((document.getElementById('booking-flight') as HTMLInputElement).placeholder).toBe('e.g. A3 601 / BA 632');
    type('dropoff', 'Ath');
    submit();
    const copy = bookingGuidedCopy('en');
    expect(alerts()).toEqual([copy.errFlight, copy.errAddress]);
    expect(send).not.toHaveBeenCalled();
    type('flight', 'A3 601'); type('dropoff', 'Hotel Grande Bretagne');
    submit();
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(send.mock.calls[0][0].get('dropoff-address')).toBe('Hotel Grande Bretagne');
    expect(send.mock.calls[0][0].get('flight-ship')).toBe('Flight: A3 601');
  });
  it.each([['rafina_to_airport', 'Rafina'], ['lavrio_to_athens', 'Lavrio']] as const)('%s asks for ship or address and never shows Piraeus gates', async (service, port) => {
    await renderForm();
    pick(service);
    expect(screen.getByLabelText(`${port} Port: ship name or hotel/address *`).getAttribute('placeholder')).toBe(`Ship name (e.g. Superferry) or hotel/address in ${port}`);
    expect(document.getElementById('booking-gate')).toBeNull();
    expect(document.querySelector('[data-transfer-booking]')?.textContent).not.toMatch(/E1\b|E12|Gate/);
    fireEvent.click(screen.getByLabelText("I don't know the ship name yet"));
    expect(hidden('pickup-address')).toBe(`${port} Port – Ship: I don't know it yet`);
    expect(hidden('piraeus-gate')).toBe('');
  });
  it('Athens City Tour: requires a pick-up address, keeps drop-off optional and hides flight, ship and gate', async () => {
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await renderForm();
    pick('athens_sights'); contact();
    for (const id of ['flight', 'ship', 'gate']) expect(document.getElementById(`booking-${id}`)).toBeNull();
    expect(screen.getByLabelText('Drop-off hotel or address (optional)')).toBeTruthy();
    submit();
    expect(alerts()).toEqual([bookingGuidedCopy('en').errAddress]);
    type('pickup', 'Plaka Hotel');
    submit();
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(send.mock.calls[0][0].get('pickup-address')).toBe('Plaka Hotel');
    expect(send.mock.calls[0][0].get('dropoff-address')).toBe('Same as pick-up');
  });
  it('clears stale answers when the service changes', async () => {
    await renderForm();
    type('flight', 'A3 601'); type('dropoff', 'Old Hotel');
    pick('athens_to_airport');
    expect((document.getElementById('booking-flight') as HTMLInputElement).value).toBe('');
    expect((document.getElementById('booking-pickup') as HTMLInputElement).value).toBe('');
    expect(hidden('dropoff-address')).toBe('Athens International Airport (ATH)');
  });
  it('confirms WhatsApp on the phone field and reports "I don\'t have WhatsApp"', async () => {
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await renderForm();
    contact(); type('flight', 'A3 601'); type('dropoff', 'Example Hotel');
    expect(document.querySelector('label[for="booking-phone"]')?.textContent).toBe('Mobile phone (with WhatsApp) *');
    const box = screen.getByLabelText("I don't have WhatsApp") as HTMLInputElement;
    expect(box.checked).toBe(false); expect(hidden('no-whatsapp')).toBe('No');
    fireEvent.click(box);
    expect(hidden('no-whatsapp')).toBe('Yes');
    expect(new URL(screen.getByRole('link', {name: /BOOK VIA WHATSAPP/i}).getAttribute('href') ?? '').searchParams.get('text')).toContain('WhatsApp available: No – customer checked "I don\'t have WhatsApp"');
    submit();
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(send.mock.calls[0][0].get('no-whatsapp')).toBe('Yes');
    expect(send.mock.calls[0][0].get('booking-details')).toContain('WhatsApp available: No – customer checked "I don\'t have WhatsApp"');
  });
  it.each(languages)('keeps three independent 0–4 seat rows and sends and confirms counts in %s', async language => {
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await renderForm(language);
    const copy = bookingFormCopy(language);
    const labels = [copy.childSeat, copy.backSeat, copy.boosterSeat];
    for (const [index, label] of labels.entries()) {
      const group = screen.getByRole('group', {name: label});
      expect(within(group).getAllByRole('button').map(button => button.textContent)).toEqual(['0', '1', '2', '3', '4']);
      expect(within(group).getByRole('button', {name: '0'}).getAttribute('aria-pressed')).toBe('true');
      fireEvent.click(within(group).getByRole('button', {name: String([2, 1, 4][index])}));
    }
    expect(hidden('child-seat-child')).toBe('2'); expect(hidden('child-seat-back')).toBe('1'); expect(hidden('child-seat-booster')).toBe('4'); expect(hidden('child-seats')).toBe('7');
    expect(hidden('luggage')).toBe('0');
    contact(); type('flight', 'A3 601'); type('dropoff', 'Example Hotel');
    submit();
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    const body = send.mock.calls[0][0];
    expect(body.get('child-seat-child')).toBe('2'); expect(body.get('child-seat-back')).toBe('1'); expect(body.get('child-seat-booster')).toBe('4'); expect(body.get('child-seats')).toBe('7');
    expect(body.get('booking-details')).toContain('Child seat (1–4 years): 2');
    expect(body.get('booking-details')).toContain('Booster with back (4–12 years): 1');
    expect(body.get('booking-details')).toContain('Booster seat (6–12 years): 4');
    await waitFor(() => expect(screen.getByRole('status')).toBeInTheDocument());
    labels.forEach((label, index) => expect(screen.getByRole('status').textContent).toContain(`${label}: ${[2, 1, 4][index]}`));
  });
  it('uses three zero-default counters, enforces seven total and confirms each luggage count', async () => {
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await renderForm();
    const copy = bookingFormCopy('en');
    for (const [label, name] of [[copy.luggageCabin, 'luggage-cabin'], [copy.luggageMedium, 'luggage-medium'], [copy.luggageLarge, 'luggage-large']] as const) {
      const group = screen.getByRole('group', {name: label});
      expect(within(group).getByRole('button', {name: '0'}).getAttribute('aria-pressed')).toBe('true');
      expect(hidden(name)).toBe('0');
    }
    expect(hidden('luggage')).toBe('0');
    const cabin = screen.getByRole('group', {name: copy.luggageCabin});
    const medium = screen.getByRole('group', {name: copy.luggageMedium});
    fireEvent.click(within(cabin).getByRole('button', {name: '7'}));
    fireEvent.click(within(medium).getByRole('button', {name: '1'}));
    expect(screen.getByRole('alert').textContent).toBe(copy.luggageError);
    expect(hidden('luggage-medium')).toBe('0');
    expect(hidden('luggage')).toBe('7');
    fireEvent.click(within(cabin).getByRole('button', {name: '2'}));
    fireEvent.click(within(medium).getByRole('button', {name: '1'}));
    expect(screen.queryByText(copy.luggageError)).toBeNull();
    expect(hidden('luggage-cabin')).toBe('2'); expect(hidden('luggage-medium')).toBe('1'); expect(hidden('luggage-large')).toBe('0'); expect(hidden('luggage')).toBe('3');
    contact(); type('flight', 'A3 601'); type('dropoff', 'Example Hotel');
    const draft = new URL(screen.getByRole('link', {name: /BOOK VIA WHATSAPP/i}).getAttribute('href') ?? '').searchParams.get('text');
    expect(draft).toContain('Luggage: 2 cabin, 1 medium, 0 large (3 total)');
    submit();
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    const body = send.mock.calls[0][0];
    expect(body.get('luggage-cabin')).toBe('2'); expect(body.get('luggage-medium')).toBe('1'); expect(body.get('luggage-large')).toBe('0'); expect(body.get('luggage')).toBe('3');
    expect(body.get('booking-details')).toContain('Luggage: 2 cabin, 1 medium, 0 large (3 total)');
    await waitFor(() => expect(screen.getByRole('status')).toBeInTheDocument());
    expect(screen.getByRole('status').textContent).toContain('2 cabin, 1 medium, 0 large (3 total)');
  });
  it.each(languages)('translates all three luggage rows, the total warning and summary in %s', language => {
    const copy = bookingFormCopy(language);
    const english = bookingFormCopy('en');
    for (const key of ['luggageCabin', 'luggageMedium', 'luggageLarge', 'luggageError'] as const) {
      expect(copy[key]).not.toBe('');
      if (language !== 'en') expect(copy[key]).not.toBe(english[key]);
    }
    expect(copy.luggageCabin).toContain('~55 cm'); expect(copy.luggageCabin).toContain('8–10 kg');
    expect(copy.luggageMedium).toContain('~65 cm'); expect(copy.luggageMedium).toContain('23 kg');
    expect(copy.luggageLarge).toContain('~75 cm'); expect(copy.luggageLarge).toContain('23 kg'); expect(copy.luggageLarge).toContain('32 kg');
    const summary = copy.luggageSummary(2, 1, 0);
    expect(summary).not.toContain('{{'); expect(summary).toContain('2'); expect(summary).toContain('1'); expect(summary).toContain('0'); expect(summary).toContain('3');
  });
  it('posts every field name once from the visible form, old and new', async () => {
    await renderForm();
    const names = Array.from(document.querySelectorAll('[data-transfer-booking] form [name]')).map(field => field.getAttribute('name'));
    expect(new Set(names).size).toBe(names.length);
    for (const name of ['form-name', 'bot-field', ...booking.netlifyBookingFields].filter(name => name !== 'booking-details')) expect(names).toContain(name);
    expect(booking.netlifyBookingFields).toEqual(expect.arrayContaining(['piraeus-location-type', 'piraeus-gate', 'flight-number', 'ship-name', 'no-whatsapp', 'luggage-cabin', 'luggage-medium', 'luggage-large']));
  });
  it.each(languages)('shows translated labels, helpers and inline errors in %s', async language => {
    const copy = bookingGuidedCopy(language);
    const english = bookingGuidedCopy('en');
    if (language !== 'en') for (const key of Object.keys(english) as (keyof typeof english)[]) {
      if (!['shipPlaceholder'].includes(key)) expect(copy[key], `${language}.${key}`).not.toBe(english[key]);
    }
    for (const value of Object.values(copy)) {expect(value).not.toMatch(/1\s*[–-]\s*4\b|LTD|ΕΕ/); expect(value.trim()).not.toBe('');}
    expect(copy.phoneLabel).toContain('WhatsApp'); expect(copy.noWhatsapp).toContain('WhatsApp'); expect(copy.airport).toContain('ATH');
    expect(copy.gatePlaceholder).toContain('E1–E12'); expect(copy.gateHelp).toContain('E11'); expect(copy.gateHelp).toContain('E12');
    await renderForm(language);
    pick('port_to_airport');
    submit();
    const shown = alerts();
    for (const message of [copy.errShip, copy.errGate, copy.errFlight]) expect(shown).toContain(message);
    const text = document.querySelector('[data-transfer-booking]')?.textContent ?? '';
    for (const label of [copy.phoneLabel, copy.noWhatsapp, copy.piraeusShip, copy.piraeusAddress, copy.shipLabel, copy.shipUnknown, copy.gateLabel, copy.gateHelp, copy.flightLabel, copy.flightHelp, copy.flightUnknown, copy.airport, `E11 – ${copy.gateE11}`, `E12 – ${copy.gateE12}`]) expect(text).toContain(label);
    cleanup();
    await renderForm(language);
    submit();
    expect(alerts()).toContain(copy.errAddress);
  });
  it('covers exactly the eight site languages', () => expect([...bookingGuidedLanguages].sort()).toEqual([...languages].sort()));
});

describe('mobile Iris replaces the floating WhatsApp button', () => {
  const css = readFileSync('src/index.css', 'utf8');
  const mobile = css.slice(css.indexOf('@media (max-width: 767px)'), css.indexOf('@layer base'));
  it('hides the green floating button on phones only', () => {
    expect(mobile).toContain('.floating-whatsapp { display: none; }');
    expect(css.replace(mobile, '')).not.toContain('.floating-whatsapp');
    expect(readFileSync('src/pages/Index.tsx', 'utf8')).toContain('data-testid="floating-whatsapp"');
  });
  it('keeps a captioned 56px mobile circle and aligns it beside the homepage title', () => {
    expect(mobile).toContain('.iris-launcher { left: auto; right: 1.5rem; bottom: calc(3rem + env(safe-area-inset-bottom, 0px) + var(--cookie-offset, 0px) + var(--iris-lift, 0px)); }');
    expect(mobile).toContain('.iris-launcher:not(.iris-loading)::after { content: "Iris";');
    expect(mobile).toContain('.iris-launcher:not(.iris-loading) { width: 56px; height: 56px;');
    expect(mobile).toContain('.iris-launcher .iris-launcher-label { display: none; }');
    expect(mobile).toContain('.home-iris-heading .iris-launcher { position: absolute; top: 0; right: 0; bottom: auto; }');
    expect(mobile).toContain('html[dir="rtl"] .home-iris-heading .iris-launcher { left: 0; right: auto; }');
    expect(mobile).toMatch(/\.iris-teaser \{ left: auto; right: 1\.5rem;/);
  });
});
