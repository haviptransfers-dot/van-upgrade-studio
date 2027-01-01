// Owner rule (Jan 2027): bookings need 24 hours' notice in Athens time, and every
// submission is a request that the team confirms afterwards.
export const MIN_NOTICE_HOURS = 24;
export const NOTICE_WHATSAPP_URL = 'https://wa.me/306949393700';
// Isolated so the number keeps its order inside Hebrew and Arabic sentences.
const PHONE = '\u2066+30 694 939 3700\u2069';

const athensClock = new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Athens', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'});
function athensWallClock(instant: number) {
  const part = Object.fromEntries(athensClock.formatToParts(instant).map(item => [item.type, item.value]));
  return Date.UTC(Number(part.year), Number(part.month) - 1, Number(part.day), Number(part.hour), Number(part.minute));
}
/** The instant of a pickup date and time read as Athens local time; NaN when the date is not valid. */
export function athensPickupTime(date: string, time: string) {
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const clock = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!day || !clock) return NaN;
  const wall = Date.UTC(Number(day[1]), Number(day[2]) - 1, Number(day[3]), Number(clock[1]), Number(clock[2]));
  const guess = wall - (athensWallClock(wall) - wall);
  return wall - (athensWallClock(guess) - guess);
}
/** True when the pickup is less than 24 hours away. Without a time, only when the whole day is. */
export function bookingTooSoon(date: string, time: string, now = Date.now()) {
  const pickup = athensPickupTime(date, /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : '23:59');
  return Number.isFinite(pickup) && pickup - now < MIN_NOTICE_HOURS * 3600000;
}

const copy = {
  en: ['For bookings within the next 24 hours, please contact us on WhatsApp: ', 'Thank you! Your booking request has been received. We will check availability and confirm by email or WhatsApp shortly. Your booking is confirmed only after our confirmation.', 'Sorry, something went wrong. Please contact us on WhatsApp: '],
  el: ['Για κρατήσεις εντός των επόμενων 24 ωρών, επικοινωνήστε μαζί μας στο WhatsApp: ', 'Ευχαριστούμε! Λάβαμε το αίτημα κράτησής σας. Θα ελέγξουμε τη διαθεσιμότητα και θα σας επιβεβαιώσουμε σύντομα μέσω email ή WhatsApp. Η κράτησή σας ισχύει μόνο μετά τη δική μας επιβεβαίωση.', 'Λυπούμαστε, κάτι πήγε στραβά. Επικοινωνήστε μαζί μας στο WhatsApp: '],
  de: ['Für Buchungen innerhalb der nächsten 24 Stunden kontaktieren Sie uns bitte per WhatsApp: ', 'Vielen Dank! Ihre Buchungsanfrage ist bei uns eingegangen. Wir prüfen die Verfügbarkeit und bestätigen in Kürze per E-Mail oder WhatsApp. Ihre Buchung ist erst nach unserer Bestätigung verbindlich.', 'Entschuldigung, etwas ist schiefgelaufen. Bitte kontaktieren Sie uns per WhatsApp: '],
  fr: ['Pour toute réservation dans les prochaines 24 heures, veuillez nous contacter sur WhatsApp : ', 'Merci ! Nous avons bien reçu votre demande de réservation. Nous vérifions la disponibilité et vous confirmerons très vite par e-mail ou WhatsApp. Votre réservation n’est confirmée qu’après notre confirmation.', 'Désolé, une erreur est survenue. Veuillez nous contacter sur WhatsApp : '],
  it: ['Per prenotazioni entro le prossime 24 ore, contattaci su WhatsApp: ', 'Grazie! Abbiamo ricevuto la tua richiesta di prenotazione. Verificheremo la disponibilità e ti confermeremo a breve via email o WhatsApp. La prenotazione è confermata solo dopo la nostra conferma.', 'Spiacenti, qualcosa è andato storto. Contattaci su WhatsApp: '],
  es: ['Para reservas en las próximas 24 horas, contáctenos por WhatsApp: ', '¡Gracias! Hemos recibido su solicitud de reserva. Comprobaremos la disponibilidad y le confirmaremos en breve por email o WhatsApp. Su reserva solo queda confirmada tras nuestra confirmación.', 'Lo sentimos, algo ha salido mal. Contáctenos por WhatsApp: '],
  he: ['להזמנות ב-24 השעות הקרובות, אנא צרו איתנו קשר ב-WhatsApp: ', 'תודה! בקשת ההזמנה שלכם התקבלה. נבדוק זמינות ונאשר בקרוב בדוא״ל או ב-WhatsApp. ההזמנה מאושרת רק לאחר האישור שלנו.', 'מצטערים, משהו השתבש. אנא צרו איתנו קשר ב-WhatsApp: '],
  ar: ['للحجوزات خلال الـ24 ساعة القادمة، يرجى التواصل معنا عبر WhatsApp: ', 'شكرًا لك! لقد استلمنا طلب الحجز الخاص بك. سنتحقق من التوفر ونؤكد لك قريبًا عبر البريد الإلكتروني أو WhatsApp. لا يُعد حجزك مؤكدًا إلا بعد تأكيدنا.', 'عذرًا، حدث خطأ ما. يرجى التواصل معنا عبر WhatsApp: '],
} as const;
export const bookingNoticeLanguages = Object.keys(copy) as (keyof typeof copy)[];
export function bookingNoticeCopy(language: string) {
  const [tooSoon, received, failed] = copy[(language || 'en').split('-')[0] as keyof typeof copy] ?? copy.en;
  return {tooSoon: tooSoon + PHONE, received, failed: failed + PHONE};
}
