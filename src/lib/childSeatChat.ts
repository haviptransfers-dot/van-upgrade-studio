import {seatTypes, type SeatType} from './transferBooking';

// Only a complete, bounded assistant marker may fill the customer-review fields.
export function readChatSeats(text: string): {text: string; seats?: SeatType[]} {
  const marker = text.match(/\[CHILD_SEATS:(\{[^\n]*?\})\]/);
  const visible = text.replace(/\[CHILD_SEATS:[\s\S]*$/, '').trimEnd();
  if (!marker) return {text: visible};
  try {
    const counts = JSON.parse(marker[1]);
    if (!seatTypes.every(type => Number.isInteger(counts[type]) && counts[type] >= 0 && counts[type] <= 4)) return {text: visible};
    return {text: visible, seats: seatTypes.flatMap(type => Array<SeatType>(counts[type]).fill(type))};
  } catch {return {text: visible};}
}