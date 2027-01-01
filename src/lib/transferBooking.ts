import { z } from 'zod';
import { bookingVehicles, calculatorFixedPrices, calculatorTieredPrices, NIGHT_SURCHARGE, type BookingVehicle } from '@/data/homepageFares';
import { isValidName, isValidPhone } from './contactValidation';
import { bookingTooSoon } from './bookingNotice';

export const bookingServices = ['airport_to_athens', 'athens_to_airport', 'port_to_athens', 'athens_to_port', 'airport_to_port', 'port_to_airport', 'lavrio_to_athens', 'athens_to_lavrio', 'lavrio_to_port', 'port_to_lavrio', 'airport_to_lavrio', 'lavrio_to_airport', 'rafina_to_athens', 'athens_to_rafina', 'airport_to_rafina', 'rafina_to_airport', 'sounio', 'athens_sights', 'nafplio', 'meteora', 'delphi'] as const;
export type BookingService = typeof bookingServices[number];
export const bookingEnglishRoutes: Record<BookingService, string> = {
  airport_to_athens: 'Airport to Athens', athens_to_airport: 'Athens to Airport',
  port_to_athens: 'Piraeus to Athens', athens_to_port: 'Athens to Piraeus',
  airport_to_port: 'Airport to Piraeus', port_to_airport: 'Piraeus to Airport',
  lavrio_to_athens: 'Lavrio to Athens', athens_to_lavrio: 'Athens to Lavrio',
  lavrio_to_port: 'Lavrio to Piraeus', port_to_lavrio: 'Piraeus to Lavrio',
  airport_to_lavrio: 'Airport to Lavrio', lavrio_to_airport: 'Lavrio to Airport',
  rafina_to_athens: 'Rafina to Athens', athens_to_rafina: 'Athens to Rafina',
  airport_to_rafina: 'Airport to Rafina', rafina_to_airport: 'Rafina to Airport',
  sounio: 'Cape Sounion (5H)', athens_sights: 'Athens City Tour (3H)',
  nafplio: 'Nafplio Tour (Full Day (10 hours))', meteora: 'Meteora Tour (Full Day (12 hours))',
  delphi: 'Delphi Tour (Full Day (10 hours))',
};
export function bookingEmailSubject(reference: string, service: BookingService) {
  return `New booking request ${reference} – ${bookingEnglishRoutes[service]}`;
}
export const seatTypes = ['child', 'back', 'booster'] as const;
export type SeatType = typeof seatTypes[number];
export const seatLabels = {child: 'Child seat (1–4 years)', back: 'Booster with back (4–12 years)', booster: 'Booster seat (6–12 years)'} as const;
export const bookingSeatCounts = (seats: readonly SeatType[]) => ({child: seats.filter(type => type === 'child').length, back: seats.filter(type => type === 'back').length, booster: seats.filter(type => type === 'booster').length});
export const bookingSeatDescription = (seats: readonly SeatType[]) => {const counts = bookingSeatCounts(seats); return seatTypes.map(type => `${seatLabels[type]}: ${counts[type]}`).join(', ');};
export const bookingDefaults = {service: 'airport_to_athens' as BookingService, passengers: 2, luggage: 0, luggageCabin: 0, luggageMedium: 0, luggageLarge: 0, seats: [] as SeatType[]};
export const bookingLuggageTotal = (booking: {luggageCabin?: number; luggageMedium?: number; luggageLarge?: number}) => (booking.luggageCabin ?? 0) + (booking.luggageMedium ?? 0) + (booking.luggageLarge ?? 0);
export const bookingTours: readonly BookingService[] = ['sounio', 'athens_sights', 'nafplio', 'meteora', 'delphi'];
export const vehicleKeys = ['vito', 'vclass'] as const satisfies readonly BookingVehicle[];
export const vehicleLabel = (vehicle: BookingVehicle) => bookingVehicles.find(item => item.key === vehicle)!.label;
export function bookingFare(service: BookingService, passengers: number, night: boolean, vehicle: BookingVehicle = 'vito') {
  const fixed = calculatorFixedPrices as Partial<Record<BookingService, number>>;
  const tiers = calculatorTieredPrices as Partial<Record<BookingService, {upTo4: number; fiveToSeven: number}>>;
  const tier = tiers[service];
  const base = fixed[service] ?? (tier ? passengers <= 4 ? tier.upTo4 : tier.fiveToSeven : 0);
  const option = bookingVehicles.find(item => item.key === vehicle)!;
  return base + (bookingTours.includes(service) ? option.tour : option.transfer) + (night ? NIGHT_SURCHARGE : 0);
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
export type BookingEndpoint = 'airport' | 'piraeus' | 'rafina' | 'lavrio' | 'address' | 'tourDropoff';
const endpointOf = {airport: 'airport', port: 'piraeus', athens: 'address', lavrio: 'lavrio', rafina: 'rafina'} as const;
// Every service maps to the kind of place the customer is collected from and taken to.
export function bookingEndpoints(service: BookingService): {pickup: BookingEndpoint; dropoff: BookingEndpoint} {
  if (bookingTours.includes(service)) return {pickup: 'address', dropoff: 'tourDropoff'};
  const [from, to] = service.split('_to_') as (keyof typeof endpointOf)[];
  return {pickup: endpointOf[from], dropoff: endpointOf[to]};
}
export const BOOKING_UNKNOWN = "I don't know it yet";
export const AIRPORT_ADDRESS = 'Athens International Airport (ATH)';
export const SAME_AS_PICKUP = 'Same as pick-up';
export const piraeusGates = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9', 'E10', 'E11 – Cruise Terminal A (Miaoulis)', 'E12 – Cruise Terminals B & C (Themistokles / Alkimos)', BOOKING_UNKNOWN] as const;
export const MIN_ADDRESS_LENGTH = 4;
export const transferBookingSchema = z.object({
  service: z.enum(bookingServices), vehicle: z.enum(vehicleKeys).default('vito'), passengers: z.number().int().min(1).max(7), night: z.boolean(),
  date: z.string().refine(validBookingDate).refine(value => value >= localDate()), time: z.string().refine(validBookingTime),
  name: z.string().trim().refine(isValidName), email: z.string().trim().email().max(200), phone: z.string().trim().refine(isValidPhone),
  pickup: z.string().trim().max(300).default(''), dropoff: z.string().trim().max(300).default(''), flight: z.string().trim().max(100).default(''), requests: z.string().trim().max(2000),
  flightUnknown: z.boolean().default(false), piraeusType: z.enum(['ship', 'address']).default('ship'), ship: z.string().trim().max(100).default(''), shipUnknown: z.boolean().default(false),
  gate: z.union([z.enum(piraeusGates), z.literal('')]).default(''), portUnknown: z.boolean().default(false), noWhatsapp: z.boolean().default(false),
  seats: z.array(z.enum(seatTypes)).max(12).refine(seats => seatTypes.every(type => seats.filter(seat => seat === type).length <= 4)), luggage: z.number().int().min(0).max(7),
  luggageCabin: z.number().int().min(0).max(7), luggageMedium: z.number().int().min(0).max(7), luggageLarge: z.number().int().min(0).max(7),
}).superRefine((booking, context) => {
  if (bookingTooSoon(booking.date, booking.time)) context.addIssue({code: z.ZodIssueCode.custom, path: ['notice'], message: 'notice'});
  const luggageTotal = bookingLuggageTotal(booking);
  if (luggageTotal > 7 || booking.luggage !== luggageTotal) context.addIssue({code: z.ZodIssueCode.custom, path: ['luggage'], message: 'luggage'});
  const ends = bookingEndpoints(booking.service);
  const missing = (field: string) => context.addIssue({code: z.ZodIssueCode.custom, path: [field], message: field});
  for (const side of ['pickup', 'dropoff'] as const) {
    const type = ends[side];
    const text = booking[side] ?? '';
    if (type === 'airport') {if (!booking.flightUnknown && !booking.flight) missing('flight');}
    else if (type === 'piraeus' && booking.piraeusType !== 'address') {if (!booking.shipUnknown && !booking.ship) missing('ship'); if (!booking.gate) missing('gate');}
    else if (type === 'rafina' || type === 'lavrio') {if (!booking.portUnknown && text.length < 2) missing(side);}
    else if (type !== 'tourDropoff' && text.length < MIN_ADDRESS_LENGTH) missing(side);
  }
});
export type TransferBooking = z.infer<typeof transferBookingSchema>;
type TripInput = Pick<TransferBooking, 'service'> & Partial<Pick<TransferBooking, 'pickup' | 'dropoff' | 'flight' | 'flightUnknown' | 'piraeusType' | 'ship' | 'shipUnknown' | 'gate' | 'portUnknown' | 'noWhatsapp'>>;
// Turns the guided answers into the address, flight, ship and gate values the business receives (always in English).
export function resolveBookingTrip(booking: TripInput) {
  const ends = bookingEndpoints(booking.service);
  const types = [ends.pickup, ends.dropoff];
  const piraeusLocationType = types.includes('piraeus') ? booking.piraeusType === 'address' ? 'address' : 'ship' : '';
  const flightNumber = types.includes('airport') ? booking.flightUnknown ? BOOKING_UNKNOWN : (booking.flight ?? '').trim() : '';
  const shipName = piraeusLocationType === 'ship' ? booking.shipUnknown ? BOOKING_UNKNOWN : (booking.ship ?? '').trim() : '';
  const piraeusGate = piraeusLocationType === 'ship' ? booking.gate ?? '' : '';
  const address = (side: 'pickup' | 'dropoff') => {
    const type = ends[side];
    const text = (booking[side] ?? '').trim();
    if (type === 'airport') return AIRPORT_ADDRESS;
    if (type === 'piraeus' && piraeusLocationType === 'ship') return `Piraeus Port – ${shipName} – Gate ${piraeusGate}`;
    if (type === 'rafina' || type === 'lavrio') {
      const port = type === 'rafina' ? 'Rafina Port' : 'Lavrio Port';
      return booking.portUnknown ? `${port} – Ship: ${BOOKING_UNKNOWN}` : text ? `${port} – ${text}` : '';
    }
    return type === 'tourDropoff' && !text ? SAME_AS_PICKUP : text;
  };
  const flightShip = [flightNumber && `Flight: ${flightNumber}`, piraeusLocationType === 'ship' && `Ship: ${shipName} (Gate ${piraeusGate.replace(/ \([^)]*\)$/, '')})`].filter(Boolean).join(' | ');
  return {pickupAddress: address('pickup'), dropoffAddress: address('dropoff'), flightNumber, shipName, piraeusGate, piraeusLocationType, flightShip, noWhatsapp: Boolean(booking.noWhatsapp)};
}
// English lines shared by the notification email and the WhatsApp / email drafts.
export function guidedDetailLines(trip: ReturnType<typeof resolveBookingTrip>) {
  return {
    whatsapp: `WhatsApp available: ${trip.noWhatsapp ? 'No – customer checked "I don\'t have WhatsApp"' : 'Yes'}`,
    trip: [...(trip.flightNumber ? [`Flight number: ${trip.flightNumber}`] : []), ...(trip.piraeusLocationType === 'ship' ? [`Ship name: ${trip.shipName}`, `Piraeus gate: ${trip.piraeusGate}`] : [])],
  };
}
export function bookingReference(now = new Date(), random = globalThis.crypto) {
  const suffix = Array.from(random.getRandomValues(new Uint8Array(4)), value => '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'[value % 36]).join('');
  return `HA-${localDate(now).slice(2).replace(/-/g, '')}-${suffix}`;
}
export const netlifyBookingFields = ['subject', 'booking-details', 'service', 'vehicle', 'date', 'time', 'passengers', 'night-rate', 'total-price', 'name', 'email', 'phone', 'pickup-address', 'dropoff-address', 'flight-ship', 'piraeus-location-type', 'piraeus-gate', 'flight-number', 'ship-name', 'no-whatsapp', 'child-seats', 'child-seat-types', 'child-seat-child', 'child-seat-back', 'child-seat-booster', 'luggage', 'luggage-cabin', 'luggage-medium', 'luggage-large', 'special-requests', 'booking-reference', 'language'] as const;
export function netlifyBookingBody(booking: z.input<typeof transferBookingSchema>, reference: string, serviceLabel: string, language: string, honeypot = '') {
  const valid = transferBookingSchema.parse(booking);
  const total = `€${bookingFare(valid.service, valid.passengers, valid.night, valid.vehicle)}`;
  const trip = resolveBookingTrip(valid);
  const seatTypesText = bookingSeatDescription(valid.seats);
  return new URLSearchParams({
    'form-name': 'booking', 'bot-field': honeypot, subject: bookingEmailSubject(reference, valid.service),
    'booking-details': compactBookingDetails(valid, reference, serviceLabel, total, seatTypesText, language), service: serviceLabel, vehicle: vehicleLabel(valid.vehicle), date: valid.date, time: valid.time,
    passengers: String(valid.passengers), 'night-rate': valid.night ? 'Yes' : 'No', 'total-price': total,
    name: valid.name, email: valid.email, phone: valid.phone, 'pickup-address': trip.pickupAddress, 'dropoff-address': trip.dropoffAddress, 'flight-ship': trip.flightShip,
    'piraeus-location-type': trip.piraeusLocationType, 'piraeus-gate': trip.piraeusGate, 'flight-number': trip.flightNumber, 'ship-name': trip.shipName, 'no-whatsapp': trip.noWhatsapp ? 'Yes' : 'No',
    'child-seats': String(valid.seats.length), 'child-seat-types': seatTypesText,
    'child-seat-child': String(bookingSeatCounts(valid.seats).child), 'child-seat-back': String(bookingSeatCounts(valid.seats).back), 'child-seat-booster': String(bookingSeatCounts(valid.seats).booster),
    luggage: String(bookingLuggageTotal(valid)), 'luggage-cabin': String(valid.luggageCabin), 'luggage-medium': String(valid.luggageMedium), 'luggage-large': String(valid.luggageLarge), 'special-requests': valid.requests, 'booking-reference': reference, language,
  });
}
// Owner-requested compact layout: one "Label: Value" line per field, one blank line between sections.
export function compactBookingDetails(b: TransferBooking, reference: string, serviceLabel: string, total: string, seatTypesText: string, language: string) {
  const trip = resolveBookingTrip(b);
  const guided = guidedDetailLines(trip);
  return [
    [`Booking reference: ${reference}`, `Name: ${b.name}`, `Telephone (WhatsApp & Viber): ${b.phone}`, guided.whatsapp, `Email: ${b.email}`],
    [`Service: ${serviceLabel}`, `Vehicle: ${vehicleLabel(b.vehicle)}`, `Pickup: ${trip.pickupAddress}`, `Destination: ${trip.dropoffAddress}`, ...guided.trip, `Flight number or Ship name: ${trip.flightShip}`, `Date: ${b.date}`, `Time: ${b.time}`],
    [`Passengers: ${b.passengers}`, `Child seats: ${b.seats.length}`, `Child seat types: ${seatTypesText}`, ...seatTypes.map(type => `${seatLabels[type]}: ${bookingSeatCounts(b.seats)[type]}`), `Luggage: ${b.luggageCabin} cabin, ${b.luggageMedium} medium, ${b.luggageLarge} large (${bookingLuggageTotal(b)} total)`],
    [`Night Rate: ${b.night ? 'Yes' : 'No'}`, `Total Price: ${total}`],
    [`Additional information: ${b.requests}`, `Language: ${language}`],
  ].map(section => section.join('\n')).join('\n\n');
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
