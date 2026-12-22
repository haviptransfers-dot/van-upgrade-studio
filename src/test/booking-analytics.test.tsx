import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {createInstance} from 'i18next';
import {I18nextProvider} from 'react-i18next';
import {readFileSync} from 'node:fs';
import TransferBookingForm from '@/components/TransferBookingForm';
import * as booking from '@/lib/transferBooking';
import {bookingFare} from '@/lib/transferBooking';
import en from '@/i18n/locales/en';

const customer = {time: '13:05', name: 'Private Person', email: 'private@example.com', phone: '6901234567', pickup: 'Secret Street 1', dropoff: 'Hidden Hotel', requests: 'Private comment'};
afterEach(() => {cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); delete (window as unknown as {posthog?: unknown}).posthog;});

async function fillForm(language = 'en') {
  vi.useFakeTimers({toFake: ['Date']});
  vi.setSystemTime(new Date(2026, 11, 5, 13));
  const capture = vi.fn();
  (window as unknown as {posthog: unknown}).posthog = {capture};
  const i18n = createInstance();
  const translation = language === 'en' ? en : (await import(`../i18n/locales/${language}.ts`)).default;
  await i18n.init({lng: language, resources: {[language]: {translation}}, interpolation: {escapeValue: false}});
  render(<I18nextProvider i18n={i18n}><TransferBookingForm /></I18nextProvider>);
  fireEvent.click(document.getElementById('booking-date')!);
  fireEvent.click(screen.getByRole('gridcell', {name: '7'}));
  for (const [id, value] of Object.entries(customer)) fireEvent.change(document.getElementById(`booking-${id}`)!, {target: {value}});
  return capture;
}
const submit = () => fireEvent.submit(document.querySelector('form[name="booking"]')!);

describe('booking_form_submitted', () => {
  it.each(['en', 'el', 'de', 'fr', 'es', 'it', 'he', 'ar'])('is sent once, only after a confirmed booking, without personal details (%s)', async language => {
    vi.spyOn(booking, 'submitNetlifyBooking').mockResolvedValue(undefined);
    const capture = await fillForm(language);
    fireEvent.click(document.querySelector('[data-vehicle="vclass"]')!);
    expect(capture).not.toHaveBeenCalled();
    submit();
    await waitFor(() => expect(screen.getByRole('status')).toBeTruthy());
    expect(capture).toHaveBeenCalledTimes(1);
    expect(capture).toHaveBeenCalledWith('booking_form_submitted', {route: 'Airport to Athens', passengers: 2, price: 100, language, vehicle: 'V-Class VIP'});
    const sent = JSON.stringify(capture.mock.calls);
    for (const value of Object.values(customer).filter(value => value !== customer.time)) expect(sent).not.toContain(value);
    expect(sent).not.toContain('690123');
  });
  it('is not sent when the booking fails or is blocked by validation', async () => {
    vi.spyOn(booking, 'submitNetlifyBooking').mockRejectedValue(new Error('not accepted'));
    const capture = await fillForm();
    submit();
    await waitFor(() => expect(booking.submitNetlifyBooking).toHaveBeenCalledTimes(1));
    expect(capture).not.toHaveBeenCalled();
    cleanup();
    const second = await fillForm();
    fireEvent.change(document.getElementById('booking-name')!, {target: {value: ''}});
    submit();
    expect(second).not.toHaveBeenCalled();
  });
  it('is not sent from preview hosting, where no booking is delivered', async () => {
    vi.spyOn(booking, 'submitNetlifyBooking').mockRejectedValue(new booking.NetlifyPreviewError());
    const capture = await fillForm();
    submit();
    await waitFor(() => expect(booking.submitNetlifyBooking).toHaveBeenCalledTimes(1));
    expect(capture).not.toHaveBeenCalled();
  });
});

describe('owner fare rules for both vehicles', () => {
  it('keeps Vito Airport–Athens at €85 and V-Class at €100, with +€20 at night for both', () => {
    expect(bookingFare('airport_to_athens', 2, false, 'vito')).toBe(85);
    expect(bookingFare('airport_to_athens', 2, false, 'vclass')).toBe(100);
    expect(bookingFare('airport_to_athens', 2, true, 'vito')).toBe(105);
    expect(bookingFare('airport_to_athens', 2, true, 'vclass')).toBe(120);
  });
  it.each(['sounio', 'athens_sights', 'nafplio', 'meteora', 'delphi'] as const)('prices the %s V-Class tour at the Vito tour +€50', tour => {
    expect(bookingFare(tour, 2, false, 'vclass')).toBe(bookingFare(tour, 2, false, 'vito') + 50);
  });
});

describe('internal visits', () => {
  const html = readFileSync('index.html', 'utf8');
  it('remembers ?internal=1 on the device and registers is_internal with PostHog', () => {
    expect(html).toContain("get('internal') === '1') localStorage.setItem('ha_internal', '1')");
    expect(html).toContain("if (localStorage.getItem('ha_internal') === '1') posthog.register({ is_internal: true })");
    expect(html.indexOf('posthog.register({ is_internal: true })')).toBeGreaterThan(html.indexOf("posthog.init('phc_"));
  });
});

describe('V-Class vehicle card', () => {
  it.each(['en', 'el', 'de', 'fr', 'es', 'it', 'he', 'ar'])('has an on-request label in %s', async language => {
    const locale = (await import(`../i18n/locales/${language}.ts`)).default;
    expect(locale.calc.priceList.onRequest.length).toBeGreaterThan(3);
  });
});
