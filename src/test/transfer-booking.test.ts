import {describe, expect, it, vi} from 'vitest';
import {bookingDefaults, bookingFare, bookingReference, bookingServices, netlifyBookingBody, nightBookingTime, seatLabels, transferBookingSchema, type TransferBooking} from '@/lib/transferBooking';
import en from '@/i18n/locales/en';

const booking: TransferBooking = {service: 'airport_to_athens', passengers: 2, night: false, date: '2099-12-12', time: '12:00', name: 'Alex Example', email: 'alex@example.com', phone: '+30 690 123 4567', pickup: 'Pickup Hotel', dropoff: 'Example Hotel', flight: 'A3 601', ship: 'Blue Star Delos', gate: 'E7', seats: [], luggage: 2, luggageCabin: 1, luggageMedium: 1, luggageLarge: 0, requests: ''};
describe('calculator booking rules', () => {
  it.each(bookingServices)('sends an English subject with its own reference for %s in all eight languages', service => {
    for (const language of ['en', 'el', 'de', 'fr', 'it', 'es', 'ar', 'he']) {
      const body = netlifyBookingBody({...booking, service}, 'HA-261208-WZSY', 'Localized route', language);
      expect(body.get('subject')).toBe(`New booking request HA-261208-WZSY – ${en.calc.services[service]}`);
      expect(body.get('service')).toBe('Localized route');
      expect(netlifyBookingBody({...booking, service}, 'HA-261208-ABCD', 'Localized route', language).get('subject')).not.toBe(body.get('subject'));
    }
  });
  it('accepts December 7, not past July 12 or impossible dates, on December 5 2026', () => {
    vi.useFakeTimers({toFake: ['Date']});
    vi.setSystemTime(new Date(2026, 11, 5, 13));
    try {
      expect(transferBookingSchema.safeParse({...booking, date: '2026-12-07', time: '13:05'}).success).toBe(true);
      expect(transferBookingSchema.safeParse({...booking, date: '2026-07-12', time: '13:05'}).success).toBe(false);
      expect(transferBookingSchema.safeParse({...booking, date: '2027-02-31', time: '13:05'}).success).toBe(false);
    } finally {vi.useRealTimers();}
  });
  it('starts every form on Airport to Athens', () => expect(bookingDefaults.service).toBe('airport_to_athens'));
  it.each([
    ['lavrio_to_athens', 120, 130], ['athens_to_lavrio', 120, 130],
    ['lavrio_to_port', 130, 140], ['port_to_lavrio', 130, 140],
    ['airport_to_lavrio', 95, 105], ['lavrio_to_airport', 95, 105],
    ['rafina_to_athens', 85, 100], ['athens_to_rafina', 85, 100],
    ['airport_to_rafina', 85, 100], ['rafina_to_airport', 85, 100],
  ] as const)('prices %s at €%s for up to 4, €%s for 5–7, plus €20 at night', (service, low, high) => {
    expect(bookingFare(service, 4, false)).toBe(low);
    expect(bookingFare(service, 5, false)).toBe(high);
    expect(bookingFare(service, 2, true)).toBe(low + 20);
    expect(transferBookingSchema.safeParse({...booking, service}).success).toBe(true);
  });
  it('keeps the original services in order with the Lavrio then Rafina routes before the tours', () => expect(bookingServices).toEqual(['airport_to_athens', 'athens_to_airport', 'port_to_athens', 'athens_to_port', 'airport_to_port', 'port_to_airport', 'lavrio_to_athens', 'athens_to_lavrio', 'lavrio_to_port', 'port_to_lavrio', 'airport_to_lavrio', 'lavrio_to_airport', 'rafina_to_athens', 'athens_to_rafina', 'airport_to_rafina', 'rafina_to_airport', 'sounio', 'athens_sights', 'nafplio', 'meteora', 'delphi']));
  it('defaults to no child seats', () => expect(bookingDefaults.seats).toEqual([]));
  it('defaults all three luggage counts and their total to zero', () => expect(bookingDefaults).toMatchObject({luggage: 0, luggageCabin: 0, luggageMedium: 0, luggageLarge: 0}));
  it('allows at most seven passengers', () => {expect(transferBookingSchema.safeParse({...booking, passengers: 7}).success).toBe(true); expect(transferBookingSchema.safeParse({...booking, passengers: 8}).success).toBe(false);});
  it('allows zero to four of each child-seat type', () => {expect(transferBookingSchema.safeParse({...booking, seats: Array(4).fill('child')}).success).toBe(true); expect(transferBookingSchema.safeParse({...booking, seats: Array(5).fill('child')}).success).toBe(false);});
  it('allows up to seven suitcases across the three types', () => {
    expect(transferBookingSchema.safeParse({...booking, luggage: 0, luggageCabin: 0, luggageMedium: 0, luggageLarge: 0}).success).toBe(true);
    expect(transferBookingSchema.safeParse({...booking, luggage: 7, luggageCabin: 2, luggageMedium: 2, luggageLarge: 3}).success).toBe(true);
    expect(transferBookingSchema.safeParse({...booking, luggage: 8, luggageCabin: 3, luggageMedium: 3, luggageLarge: 2}).success).toBe(false);
    expect(transferBookingSchema.safeParse({...booking, luggage: 5, luggageCabin: 2, luggageMedium: 2, luggageLarge: 2}).success).toBe(false);
  });
  it('uses the three owner-specified age labels', () => expect(seatLabels).toEqual({child: 'Child seat (1–4 years)', back: 'Booster with back (4–12 years)', booster: 'Booster seat (6–12 years)'}));
  it.each(['date', 'time', 'name', 'email', 'phone'] as const)('requires %s', field => expect(transferBookingSchema.safeParse({...booking, [field]: ''}).success).toBe(false));
  it('allows special requests to be empty', () => expect(transferBookingSchema.safeParse(booking).success).toBe(true));
  it('charges airport fares at €85 and €100 for five to seven passengers', () => {expect(bookingFare('airport_to_athens', 2, false)).toBe(85); expect(bookingFare('airport_to_athens', 5, false)).toBe(100);});
  it('adds exactly €20 per trip at night, not per passenger', () => {expect(bookingFare('airport_to_athens', 2, true)).toBe(105); expect(bookingFare('airport_to_athens', 7, true)).toBe(120);});
  it('automatically enables night rate from 00:00 through 05:00 inclusive', () => {expect(nightBookingTime('00:00')).toBe(true); expect(nightBookingTime('04:59')).toBe(true); expect(nightBookingTime('05:00')).toBe(true); expect(nightBookingTime('05:01')).toBe(false); expect(nightBookingTime('23:59')).toBe(false); expect(nightBookingTime('')).toBe(false); expect(nightBookingTime('04:60')).toBe(false);});
  it('does not add seat or luggage charges to a quote', () => {const body = netlifyBookingBody({...booking, seats: ['child', 'booster'], luggage: 7, luggageCabin: 2, luggageMedium: 2, luggageLarge: 3}, 'HA-261205-ABCD', 'Airport to Athens', 'en'); expect(body.get('total-price')).toBe('€85');});
  it.each(bookingServices)('adds €15 to transfers and €50 to tours for V-Class VIP on %s, leaving Vito VIP unchanged', service => {
    const tour = ['sounio', 'athens_sights', 'nafplio', 'meteora', 'delphi'].includes(service);
    for (const passengers of [2, 6]) for (const night of [false, true]) {
      const vito = bookingFare(service, passengers, night);
      expect(bookingFare(service, passengers, night, 'vito')).toBe(vito);
      expect(bookingFare(service, passengers, night, 'vclass')).toBe(vito + (tour ? 50 : 15));
    }
  });
  it('prices V-Class VIP airport to Athens from €100 with the same €20 night fee', () => {expect(bookingFare('airport_to_athens', 2, false, 'vclass')).toBe(100); expect(bookingFare('airport_to_athens', 2, true, 'vclass')).toBe(120); expect(bookingFare('athens_sights', 2, false, 'vclass')).toBe(230);});
  it('states the chosen vehicle and its final price in the booking email', () => {
    const body = netlifyBookingBody({...booking, vehicle: 'vclass'}, 'HA-261205-ABCD', 'Airport to Athens', 'en');
    expect(body.get('vehicle')).toBe('V-Class VIP'); expect(body.get('total-price')).toBe('€100');
    expect(body.get('booking-details')).toContain('Service: Airport to Athens\nVehicle: V-Class VIP\n'); expect(body.get('booking-details')).toContain('Total Price: €100');
    expect(netlifyBookingBody(booking, 'HA-261205-ABCD', 'Airport to Athens', 'en').get('vehicle')).toBe('Vito VIP');
  });
  it('generates the requested reference with local submission date', () => {const random = {getRandomValues: (values: Uint8Array) => {values.set([10, 11, 12, 13]); return values;}} as Crypto; expect(bookingReference(new Date(2026, 11, 5), random)).toBe('HA-261205-ABCD');});
  it('includes every selection and contact field in the Netlify submission', () => {
    const body = netlifyBookingBody({...booking, time: '01:00', night: true, seats: ['child', 'back', 'booster'], luggage: 7, luggageCabin: 2, luggageMedium: 3, luggageLarge: 2, flight: 'EX123', noWhatsapp: true, requests: 'Extra stop'}, 'HA-261205-ABCD', 'Airport to Athens', 'en');
    const details = 'Booking reference: HA-261205-ABCD\nName: Alex Example\nTelephone (WhatsApp & Viber): +30 690 123 4567\nWhatsApp available: No – customer checked "I don\'t have WhatsApp"\nEmail: alex@example.com\n\nService: Airport to Athens\nVehicle: Vito VIP\nPickup: Athens International Airport (ATH)\nDestination: Example Hotel\nFlight number: EX123\nFlight number or Ship name: Flight: EX123\nDate: 2099-12-12\nTime: 01:00\n\nPassengers: 2\nChild seats: 3\nChild seat types: Child seat (1–4 years): 1, Booster with back (4–12 years): 1, Booster seat (6–12 years): 1\nChild seat (1–4 years): 1\nBooster with back (4–12 years): 1\nBooster seat (6–12 years): 1\nLuggage: 2 cabin, 3 medium, 2 large (7 total)\n\nNight Rate: Yes\nTotal Price: €105\n\nAdditional information: Extra stop\nLanguage: en';
    expect(Object.fromEntries(body)).toEqual({'form-name': 'booking', 'bot-field': '', subject: 'New booking request HA-261205-ABCD – Airport to Athens', 'booking-details': details, service: 'Airport to Athens', vehicle: 'Vito VIP', date: '2099-12-12', time: '01:00', passengers: '2', 'night-rate': 'Yes', 'total-price': '€105', name: 'Alex Example', email: 'alex@example.com', phone: '+30 690 123 4567', 'pickup-address': 'Athens International Airport (ATH)', 'dropoff-address': 'Example Hotel', 'flight-ship': 'Flight: EX123', 'piraeus-location-type': '', 'piraeus-gate': '', 'flight-number': 'EX123', 'ship-name': '', 'no-whatsapp': 'Yes', 'child-seat-child': '1', 'child-seat-back': '1', 'child-seat-booster': '1', 'child-seats': '3', 'child-seat-types': 'Child seat (1–4 years): 1, Booster with back (4–12 years): 1, Booster seat (6–12 years): 1', luggage: '7', 'luggage-cabin': '2', 'luggage-medium': '3', 'luggage-large': '2', 'special-requests': 'Extra stop', 'booking-reference': 'HA-261205-ABCD', language: 'en'});
  });
});