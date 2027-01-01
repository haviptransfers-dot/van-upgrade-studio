import {z} from 'zod';
import {bookingServices, validBookingDate, validBookingTime, vehicleKeys} from './transferBooking';
import {isValidName, isValidPhone} from './contactValidation';

// The booking request Iris hands over once the customer has given every required detail.
const seatCount = z.number().int().min(0).max(4).default(0);
const chatBookingSchema = z.object({
  service: z.enum(bookingServices), vehicle: z.enum(vehicleKeys).default('vito'),
  name: z.string().trim().max(200).refine(isValidName), email: z.string().trim().max(200).email(), phone: z.string().trim().max(50).refine(isValidPhone),
  pickup: z.string().trim().min(2).max(300), dropoff: z.string().trim().min(2).max(300),
  date: z.string().refine(validBookingDate), time: z.string().refine(validBookingTime), passengers: z.number().int().min(1).max(7),
  luggage: z.number().int().min(0).max(7).nullish(), flight: z.string().trim().max(100).nullish(), notes: z.string().trim().max(2000).nullish(),
  child: seatCount, back: seatCount, booster: seatCount,
});
export type ChatBooking = z.infer<typeof chatBookingSchema>;

/** Hides the hand-over line from the customer; `invalid` marks a finished line that cannot be sent. */
export function readChatBooking(text: string): {text: string; booking?: ChatBooking; invalid?: boolean} {
  const visible = text.replace(/\[BOOKING:[\s\S]*$/, '').trimEnd();
  if (!text.includes('[BOOKING:')) return {text: visible};
  const marker = text.match(/\[BOOKING:(\{[^\n]*\})\]/);
  try {
    const parsed = chatBookingSchema.safeParse(JSON.parse(marker![1]));
    return parsed.success ? {text: visible, booking: parsed.data} : {text: visible, invalid: true};
  } catch {return {text: visible, invalid: true};}
}
