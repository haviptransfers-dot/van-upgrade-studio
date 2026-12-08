import { z } from 'zod';
import { calculatorFixedPrices, calculatorTieredPrices, NIGHT_SURCHARGE } from '@/data/homepageFares';
import { isValidName, isValidPhone } from './contactValidation';

export const bookingServices = ['airport_to_athens', 'athens_to_airport', 'port_to_athens', 'athens_to_port', 'airport_to_port', 'port_to_airport', 'lavrio_to_athens', 'athens_to_lavrio', 'lavrio_to_port', 'port_to_lavrio', 'airport_to_lavrio', 'lavrio_to_airport', 'rafina_to_athens', 'athens_to_rafina', 'airport_to_rafina', 'rafina_to_airport', 'sounio', 'athens_sights', 'nafplio', 'meteora', 'delphi'] as const;
export type BookingService = typeof bookingServices[number];
export const seatTypes = ['infant', 'child', 'booster'] as const;
export type SeatType = typeof seatTypes[number];
export const seatWeights = {infant: '0–13 kg', child: '9–18 kg', booster: '15–36 kg'} as const;
export const bookingDefaults = {service: 'airport_to_athens' as BookingService, passengers: 2, luggage: 2, seats: [] as SeatType[]};
export function bookingFare(service: BookingService, passengers: number, night: boolean) {
  const fixed = calculatorFixedPrices as Partial<Record<BookingService, number>>;
  const tiers = calculatorTieredPrices as Partial<Record<BookingService, {upTo4: number; fiveToSeven: number}>>;
  const tier = tiers[service];
  const base = fixed[service] ?? (tier ? passengers <= 4 ? tier.upTo4 : tier.fiveToSeven : 0);
  return base + (night ? NIGHT_SURCHARGE : 0);
}
export const validBookingTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
export const nightBookingTime = (time: string) => validBookingTime(time) && time <= '05:00';
export function validBookingDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function localDate(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export const transferBookingSchema = z.object({
  service: z.enum(bookingServices), passengers: z.number().int().min(1).max(7), night: z.boolean(),
  date: z.string().refine(validBookingDate).refine(value => value >= localDate()), time: z.string().refine(validBookingTime),
  name: z.string().trim().refine(isValidName), email: z.string().trim().email().max(200), phone: z.string().trim().refine(isValidPhone),
  pickup: z.string().trim().min(2).max(300), dropoff: z.string().trim().min(2).max(300), flight: z.string().trim().max(100), requests: z.string().trim().max(2000),
  seats: z.array(z.enum(seatTypes)).max(4), luggage: z.number().int().min(0).max(7),
});
export type TransferBooking = z.infer<typeof transferBookingSchema>;
export function bookingReference(now = new Date(), random = globalThis.crypto) {
  const suffix = Array.from(random.getRandomValues(new Uint8Array(4)), value => '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'[value % 36]).join('');
  return `HA-${localDate(now).slice(2).replace(/-/g, '')}-${suffix}`;
}
export const netlifyBookingFields = ['service', 'date', 'time', 'passengers', 'night-rate', 'total-price', 'name', 'email', 'phone', 'pickup-address', 'dropoff-address', 'flight-ship', 'child-seats', 'child-seat-types', 'luggage', 'special-requests', 'booking-reference', 'language'] as const;
export function netlifyBookingBody(booking: TransferBooking, reference: string, serviceLabel: string, language: string, honeypot = '') {
  const valid = transferBookingSchema.parse(booking);
  return new URLSearchParams({
    'form-name': 'booking', 'bot-field': honeypot, service: serviceLabel, date: valid.date, time: valid.time,
    passengers: String(valid.passengers), 'night-rate': valid.night ? 'Yes' : 'No', 'total-price': `€${bookingFare(valid.service, valid.passengers, valid.night)}`,
    name: valid.name, email: valid.email, phone: valid.phone, 'pickup-address': valid.pickup, 'dropoff-address': valid.dropoff, 'flight-ship': valid.flight,
    'child-seats': String(valid.seats.length), 'child-seat-types': valid.seats.map(type => `${type} (${seatWeights[type]})`).join(', '),
    luggage: String(valid.luggage), 'special-requests': valid.requests, 'booking-reference': reference, language,
  });
}
export class NetlifyPreviewError extends Error {}
export async function submitNetlifyBooking(body: URLSearchParams) {
  // Lovable/Vite previews cannot receive Netlify Forms: never turn a SPA's HTTP 200 into a fake success.
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.endsWith('.lovable.app')) {
    throw new NetlifyPreviewError('Netlify Forms requires Netlify hosting');
  }
  const response = await fetch('/', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: body.toString()});
  if (!response.ok || !response.headers.has('x-nf-request-id')) throw new Error('Booking was not accepted by Netlify');
}
