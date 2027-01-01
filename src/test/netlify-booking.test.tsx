import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {createInstance} from 'i18next';
import {I18nextProvider} from 'react-i18next';
import {readFileSync} from 'node:fs';
import TransferBookingForm from '@/components/TransferBookingForm';
import * as booking from '@/lib/transferBooking';
import en from '@/i18n/locales/en';

afterEach(() => {cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers();});
async function renderForm(language = 'en') {
  const i18n = createInstance();
  const translation = language === 'en' ? en : (await import(`../i18n/locales/${language}.ts`)).default;
  await i18n.init({lng: language, resources: {[language]: {translation}}, interpolation: {escapeValue: false}});
  render(<I18nextProvider i18n={i18n}><TransferBookingForm /></I18nextProvider>);
}
describe('Netlify booking destination', () => {
  it.each(['en', 'el', 'de', 'fr', 'es', 'it', 'he', 'ar'])('accepts 7 December 2026 at 01:05 PM from the calendar in %s', async language => {
    vi.useFakeTimers({toFake: ['Date']});
    vi.setSystemTime(new Date(2026, 11, 5, 13));
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await renderForm(language);
    const dateButton = document.getElementById('booking-date');
    if (!dateButton) throw new Error('Missing desktop calendar trigger');
    fireEvent.click(dateButton);
    fireEvent.click(screen.getByRole('gridcell', {name: '7'}));
    for (const [id, value] of Object.entries({time: '13:05', name: 'Date Test', email: 'date@example.com', phone: '6901234567', flight: 'A3 601', dropoff: 'Athens Hotel'})) {
      const input = document.getElementById(`booking-${id}`);
      if (!input) throw new Error(`Missing input: ${id}`);
      fireEvent.change(input, {target: {value}});
    }
    const form = document.querySelector('form[name="booking"]');
    if (!form) throw new Error('Missing booking form');
    fireEvent.submit(form);
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(send.mock.calls[0]?.[0].get('date')).toBe('2026-12-07');
    expect(send.mock.calls[0]?.[0].get('time')).toBe('13:05');
    expect(send.mock.calls[0]?.[0].get('total-price')).toBe('€85');
    const body = send.mock.calls[0]?.[0];
    expect(body?.get('subject')).toBe(`New booking request ${body?.get('booking-reference')} – Airport to Athens`);
    expect(document.getElementById('booking-date-error')).toBeNull();
  });
  it('registers every posted field in the static Netlify form inventory', () => {
    const document = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');
    const form = document.querySelector('form[name="booking"][data-netlify="true"]');
    expect(form).not.toBeNull();
    const names = Array.from(form?.querySelectorAll('[name]') ?? []).map(field => field.getAttribute('name'));
    expect(names.sort()).toEqual(['form-name', 'bot-field', ...booking.netlifyBookingFields].sort());
  });
  it('never submits to Netlify or reports success from preview hosting', async () => {
    vi.stubGlobal('window', {location: {hostname: 'id-preview-example.lovable.app'}});
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
    await expect(booking.submitNetlifyBooking(new URLSearchParams({'form-name': 'booking'}))).rejects.toBeInstanceOf(booking.NetlifyPreviewError);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('POSTs URL-encoded values to Netlify on production hosting', async () => {
    vi.stubGlobal('window', {location: {hostname: 'booking.example.com'}});
    const fetch = vi.fn().mockResolvedValue(new Response('', {status: 200, headers: {'x-nf-request-id': 'example'}}));
    vi.stubGlobal('fetch', fetch);
    await booking.submitNetlifyBooking(new URLSearchParams({'form-name': 'booking', name: 'Alex Example'}));
    expect(fetch).toHaveBeenCalledWith('/', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: 'form-name=booking&name=Alex+Example'});
  });
  it('does not report success when a non-Netlify page returns HTTP 200', async () => {
    vi.stubGlobal('window', {location: {hostname: 'booking.example.com'}});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>SPA</html>', {status: 200})));
    await expect(booking.submitNetlifyBooking(new URLSearchParams())).rejects.toThrow('not accepted');
  });
  it('blocks submission when the seven required fields are missing', async () => {
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await renderForm();
    fireEvent.click(screen.getByRole('button', {name: 'BOOK NOW'}));
    expect(send).not.toHaveBeenCalled();
    expect(screen.getAllByRole('alert')).toHaveLength(7);
  });
  it('uses the selected country code in WhatsApp, email and the submitted booking', async () => {
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await renderForm();
    fireEvent.change(screen.getByRole('combobox', {name: 'Phone country'}), {target: {value: 'GB'}});
    for (const [id, value] of Object.entries({date: '2099-12-12', time: '12:00', name: 'Alex Example', email: 'alex@example.com', phone: '07700 900123', flight: 'A3 601', dropoff: 'Example Hotel'})) {
      const input = document.getElementById(id === 'date' ? 'booking-date-mobile' : `booking-${id}`);
      if (!input) throw new Error(`Missing input: ${id}`);
      fireEvent.change(input, {target: {value}});
    }
    for (const name of [/BOOK VIA WHATSAPP/i, /Book by email/i]) {
      const href = screen.getByRole('link', {name}).getAttribute('href');
      expect(href).toBeTruthy();
      const url = new URL(href ?? '');
      const draft = url.searchParams.get(name.source.includes('WHATSAPP') ? 'text' : 'body');
      expect(draft).toContain('+44 7700 900123');
      expect(draft).toContain('Pick-up address / hotel: Athens International Airport (ATH)');
      expect(draft).toContain('Drop-off address / hotel: Example Hotel');
    }
    fireEvent.click(screen.getByRole('button', {name: 'BOOK NOW'}));
    await waitFor(() => expect(send).toHaveBeenCalled());
    expect(send.mock.calls[0]?.[0].get('phone')).toBe('+44 7700 900123');
    expect(send.mock.calls[0]?.[0].get('pickup-address')).toBe('Athens International Airport (ATH)');
    expect(send.mock.calls[0]?.[0].get('dropoff-address')).toBe('Example Hotel');
  });
  it('keeps requests and the reference in the summary after an accepted submission', async () => {
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await renderForm();
    for (const [id, value] of Object.entries({date: '2099-12-12', time: '01:30', name: 'Alex Example', email: 'alex@example.com', phone: '+30 690 123 4567', flight: 'A3 601', dropoff: 'Example Hotel'})) {
      const input = document.getElementById(id === 'date' ? 'booking-date-mobile' : `booking-${id}`);
      if (!input) throw new Error(`Missing input: ${id}`);
      fireEvent.change(input, {target: {value}});
    }
    fireEvent.click(screen.getByRole('button', {name: 'BOOK NOW'}));
    await waitFor(() => expect(screen.getByRole('status')).toBeInTheDocument());
    const body = send.mock.calls[0]?.[0];
    expect(body?.get('total-price')).toBe('€105');
    const reference = body?.get('booking-reference');
    expect(reference).toMatch(/^HA-\d{6}-[A-Z0-9]{4}$/);
    expect(screen.getByRole('status').textContent).toContain(reference);
    expect(screen.getByRole('status').textContent).toContain('€105');
    expect(screen.getByRole('status').textContent).toContain('Athens International Airport (ATH)');
    expect(screen.getByRole('status').textContent).toContain('Example Hotel');
  });
  it('opens the clock picker when the pick-up time field is tapped', async () => {
    await renderForm();
    const time = document.getElementById('booking-time') as HTMLInputElement | null;
    if (!time) throw new Error('Missing input: time');
    const showPicker = vi.fn();
    time.showPicker = showPicker;
    fireEvent.click(time);
    expect(showPicker).toHaveBeenCalledTimes(1);
  });
  it('uses a calendar-selected desktop date in the booking and WhatsApp draft', async () => {
    const send = vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    await renderForm();
    fireEvent.click(screen.getByRole('button', {name: 'Date'}));
    fireEvent.click(screen.getByRole('button', {name: 'Go to next month'}));
    fireEvent.click(screen.getByRole('gridcell', {name: '15'}));
    const expected = booking.localDate(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 15));
    for (const [id, value] of Object.entries({time: '12:00', name: 'Alex Example', email: 'alex@example.com', phone: '+30 690 123 4567', flight: 'A3 601', dropoff: 'Example Hotel'})) {
      const input = document.getElementById(`booking-${id}`);
      if (!input) throw new Error(`Missing input: ${id}`);
      fireEvent.change(input, {target: {value}});
    }
    const href = screen.getByRole('link', {name: /BOOK VIA WHATSAPP/i}).getAttribute('href');
    expect(new URL(href ?? '').searchParams.get('text')).toContain(expected);
    fireEvent.click(screen.getByRole('button', {name: 'BOOK NOW'}));
    await waitFor(() => expect(send).toHaveBeenCalled());
    expect(send.mock.calls[0]?.[0].get('date')).toBe(expected);
  });
});