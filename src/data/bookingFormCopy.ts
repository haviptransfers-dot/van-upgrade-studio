const translations = {
  en: ['Date', 'BOOK NOW', 'Sending…', 'Booking request sent. Your reference: {{reference}}. We will confirm by email.', 'Booking requests can be sent after Netlify Forms is activated on the published site. Please use WhatsApp or email meanwhile.', 'Pick-up address / hotel', 'Hotel name or address', 'Flight or ship number (optional)', 'Special requests (optional)', 'e.g. extra stop, large luggage, pet', 'Child seats', 'Free on request', 'Infant', 'Child', 'Booster', 'Luggage', 'Up to 7 suitcases', 'Your booking summary', 'Send another request', 'Please complete this field.', 'Enter a valid date.', 'Enter a valid time.', 'Seat', 'Booking reference', 'Your request could not be sent. Please try again or contact us via WhatsApp or email.', 'Drop-off address / hotel', 'Vehicle', "Cabin suitcases (up to ~55 cm, 8–10 kg)", "Medium suitcases (~65 cm, up to 23 kg)", "Large suitcases (~75 cm, over 23 kg up to 32 kg)", "Up to 7 suitcases in total.", "{{cabin}} cabin, {{medium}} medium, {{large}} large ({{total}} total)"],
  el: ['Ημερομηνία', 'ΚΡΑΤΗΣΗ ΤΩΡΑ', 'Αποστολή…', 'Το αίτημα κράτησης εστάλη. Ο κωδικός σας: {{reference}}. Θα επιβεβαιώσουμε μέσω email.', 'Η αποστολή αιτημάτων θα λειτουργήσει μετά την ενεργοποίηση του Netlify Forms στη δημοσιευμένη σελίδα. Μέχρι τότε χρησιμοποιήστε WhatsApp ή email.', 'Διεύθυνση / ξενοδοχείο παραλαβής', 'Όνομα ξενοδοχείου ή διεύθυνση', 'Αριθμός πτήσης ή πλοίου (προαιρετικά)', 'Ειδικά αιτήματα (προαιρετικά)', 'π.χ. επιπλέον στάση, μεγάλες αποσκευές, κατοικίδιο', 'Παιδικά καθίσματα', 'Δωρεάν κατόπιν αιτήματος', 'Βρεφικό', 'Παιδικό', 'Booster', 'Αποσκευές', 'Έως 7 βαλίτσες', 'Σύνοψη κράτησης', 'Νέο αίτημα', 'Συμπληρώστε αυτό το πεδίο.', 'Εισαγάγετε έγκυρη ημερομηνία.', 'Εισαγάγετε έγκυρη ώρα.', 'Κάθισμα', 'Κωδικός κράτησης', 'Το αίτημα δεν εστάλη. Δοκιμάστε ξανά ή επικοινωνήστε μέσω WhatsApp ή email.', 'Διεύθυνση / ξενοδοχείο προορισμού', 'Όχημα', "Βαλίτσες χειραποσκευής (έως ~55 cm, 8–10 kg)", "Μεσαίες βαλίτσες (~65 cm, έως 23 kg)", "Μεγάλες βαλίτσες (~75 cm, πάνω από 23 kg έως 32 kg)", "Έως 7 βαλίτσες συνολικά.", "Χειραποσκευές: {{cabin}}, μεσαίες: {{medium}}, μεγάλες: {{large}} (σύνολο: {{total}})"],
  de: ['Datum', 'JETZT BUCHEN', 'Wird gesendet…', 'Buchungsanfrage gesendet. Ihre Referenz: {{reference}}. Wir bestätigen per E-Mail.', 'Anfragen können nach Aktivierung von Netlify Forms auf der veröffentlichten Website gesendet werden. Nutzen Sie bis dahin WhatsApp oder E-Mail.', 'Abholadresse / Hotel', 'Hotelname oder Adresse', 'Flug- oder Schiffsnummer (optional)', 'Besondere Wünsche (optional)', 'z. B. zusätzlicher Halt, großes Gepäck, Haustier', 'Kindersitze', 'Kostenlos auf Anfrage', 'Babysitz', 'Kindersitz', 'Sitzerhöhung', 'Gepäck', 'Bis zu 7 Koffer', 'Ihre Buchungsübersicht', 'Weitere Anfrage', 'Bitte füllen Sie dieses Feld aus.', 'Geben Sie ein gültiges Datum ein.', 'Geben Sie eine gültige Uhrzeit ein.', 'Sitz', 'Buchungsreferenz', 'Ihre Anfrage konnte nicht gesendet werden. Versuchen Sie es erneut oder kontaktieren Sie uns über WhatsApp oder E-Mail.', 'Zieladresse / Hotel', 'Fahrzeug', "Handgepäckkoffer (bis ~55 cm, 8–10 kg)", "Mittelgroße Koffer (~65 cm, bis 23 kg)", "Große Koffer (~75 cm, über 23 kg bis 32 kg)", "Bis zu 7 Koffer insgesamt.", "Handgepäck: {{cabin}}, mittelgroß: {{medium}}, groß: {{large}} (insgesamt: {{total}})"],
  es: ['Fecha', 'RESERVAR AHORA', 'Enviando…', 'Solicitud de reserva enviada. Su referencia: {{reference}}. Confirmaremos por email.', 'Podrá enviar solicitudes cuando Netlify Forms esté activado en el sitio publicado. Mientras tanto, use WhatsApp o email.', 'Dirección / hotel de recogida', 'Nombre del hotel o dirección', 'Número de vuelo o barco (opcional)', 'Peticiones especiales (opcional)', 'p. ej. parada extra, equipaje grande, mascota', 'Sillas infantiles', 'Gratis bajo petición', 'Bebé', 'Niño', 'Elevador', 'Equipaje', 'Hasta 7 maletas', 'Resumen de su reserva', 'Nueva solicitud', 'Complete este campo.', 'Introduzca una fecha válida.', 'Introduzca una hora válida.', 'Silla', 'Referencia de reserva', 'No se pudo enviar la solicitud. Inténtelo de nuevo o contáctenos por WhatsApp o email.', 'Dirección / hotel de destino', 'Vehículo', "Maletas de cabina (hasta ~55 cm, 8–10 kg)", "Maletas medianas (~65 cm, hasta 23 kg)", "Maletas grandes (~75 cm, más de 23 kg y hasta 32 kg)", "Hasta 7 maletas en total.", "Cabina: {{cabin}}, medianas: {{medium}}, grandes: {{large}} (total: {{total}})"],
  fr: ['Date', 'RÉSERVER MAINTENANT', 'Envoi…', 'Demande de réservation envoyée. Votre référence : {{reference}}. Nous confirmerons par email.', 'Les demandes pourront être envoyées après activation de Netlify Forms sur le site publié. Utilisez WhatsApp ou email en attendant.', 'Adresse / hôtel de prise en charge', 'Nom de l’hôtel ou adresse', 'Numéro de vol ou de bateau (facultatif)', 'Demandes spéciales (facultatif)', 'p. ex. arrêt supplémentaire, gros bagages, animal', 'Sièges enfants', 'Gratuits sur demande', 'Bébé', 'Enfant', 'Rehausseur', 'Bagages', 'Jusqu’à 7 valises', 'Résumé de votre réservation', 'Nouvelle demande', 'Veuillez remplir ce champ.', 'Saisissez une date valide.', 'Saisissez une heure valide.', 'Siège', 'Référence de réservation', 'Votre demande n’a pas pu être envoyée. Réessayez ou contactez-nous via WhatsApp ou email.', 'Adresse / hôtel de destination', 'Véhicule', "Valises cabine (jusqu’à ~55 cm, 8–10 kg)", "Valises moyennes (~65 cm, jusqu’à 23 kg)", "Grandes valises (~75 cm, plus de 23 kg et jusqu’à 32 kg)", "Jusqu’à 7 valises au total.", "Cabine : {{cabin}}, moyennes : {{medium}}, grandes : {{large}} (total : {{total}})"],
  it: ['Data', 'PRENOTA ORA', 'Invio…', 'Richiesta di prenotazione inviata. Il tuo riferimento: {{reference}}. Confermeremo via email.', 'Le richieste potranno essere inviate dopo l’attivazione di Netlify Forms sul sito pubblicato. Nel frattempo usa WhatsApp o email.', 'Indirizzo / hotel di partenza', 'Nome dell’hotel o indirizzo', 'Numero del volo o della nave (facoltativo)', 'Richieste speciali (facoltativo)', 'es. sosta extra, bagaglio grande, animale', 'Seggiolini', 'Gratuiti su richiesta', 'Neonato', 'Bambino', 'Rialzo', 'Bagagli', 'Fino a 7 valigie', 'Riepilogo della prenotazione', 'Nuova richiesta', 'Compila questo campo.', 'Inserisci una data valida.', 'Inserisci un orario valido.', 'Seggiolino', 'Riferimento prenotazione', 'Impossibile inviare la richiesta. Riprova o contattaci via WhatsApp o email.', 'Indirizzo / hotel di destinazione', 'Veicolo', "Valigie da cabina (fino a ~55 cm, 8–10 kg)", "Valigie medie (~65 cm, fino a 23 kg)", "Valigie grandi (~75 cm, oltre 23 kg e fino a 32 kg)", "Fino a 7 valigie in totale.", "Cabina: {{cabin}}, medie: {{medium}}, grandi: {{large}} (totale: {{total}})"],
  he: ['תאריך', 'הזמינו עכשיו', 'שולח…', 'בקשת ההזמנה נשלחה. מספר הפנייה: {{reference}}. נאשר בדוא״ל.', 'ניתן לשלוח בקשות לאחר הפעלת Netlify Forms באתר שפורסם. בינתיים השתמשו ב-WhatsApp או בדוא״ל.', 'כתובת / מלון לאיסוף', 'שם מלון או כתובת', 'מספר טיסה או אונייה (לא חובה)', 'בקשות מיוחדות (לא חובה)', 'למשל עצירה נוספת, מטען גדול, חיית מחמד', 'מושבי ילדים', 'ללא תשלום לפי בקשה', 'תינוק', 'ילד', 'בוסטר', 'מטען', 'עד 7 מזוודות', 'סיכום ההזמנה שלכם', 'בקשה חדשה', 'נא למלא שדה זה.', 'הזינו תאריך תקין.', 'הזינו שעה תקינה.', 'מושב', 'מספר פנייה', 'לא ניתן לשלוח את הבקשה. נסו שוב או פנו אלינו דרך WhatsApp או דוא״ל.', 'כתובת / מלון היעד', 'רכב', "מזוודות קבינה (עד ~55 cm, 8–10 kg)", "מזוודות בינוניות (~65 cm, עד 23 kg)", "מזוודות גדולות (~75 cm, מעל 23 kg ועד 32 kg)", "עד 7 מזוודות בסך הכול.", "קבינה: {{cabin}}, בינוניות: {{medium}}, גדולות: {{large}} (סך הכול: {{total}})"],
  ar: ['التاريخ', 'احجز الآن', 'جارٍ الإرسال…', 'تم إرسال طلب الحجز. رقمك المرجعي: {{reference}}. سنؤكد عبر البريد الإلكتروني.', 'يمكن إرسال الطلبات بعد تفعيل Netlify Forms على الموقع المنشور. استخدم WhatsApp أو البريد الإلكتروني في الوقت الحالي.', 'عنوان / فندق الاستلام', 'اسم الفندق أو العنوان', 'رقم الرحلة أو السفينة (اختياري)', 'طلبات خاصة (اختياري)', 'مثل توقف إضافي، أمتعة كبيرة، حيوان أليف', 'مقاعد الأطفال', 'مجانية عند الطلب', 'رضيع', 'طفل', 'مقعد معزز', 'الأمتعة', 'حتى 7 حقائب', 'ملخص حجزك', 'طلب جديد', 'يرجى إكمال هذا الحقل.', 'أدخل تاريخًا صحيحًا.', 'أدخل وقتًا صحيحًا.', 'مقعد', 'مرجع الحجز', 'تعذر إرسال الطلب. حاول مرة أخرى أو تواصل معنا عبر WhatsApp أو البريد الإلكتروني.', 'عنوان / فندق الوجهة', 'المركبة', "حقائب اليد (حتى ~55 cm، 8–10 kg)", "حقائب متوسطة (~65 cm، حتى 23 kg)", "حقائب كبيرة (~75 cm، أكثر من 23 kg وحتى 32 kg)", "حتى 7 حقائب في المجموع.", "الكابينة: {{cabin}}، المتوسطة: {{medium}}، الكبيرة: {{large}} (المجموع: {{total}})"],
} as const;
const childSeatLabels = {
  "en": [
    "Child seat (1–4 years)",
    "Booster with back (4–12 years)",
    "Booster seat (6–12 years)"
  ],
  "el": [
    "Παιδικό κάθισμα (1–4 ετών)",
    "Booster με πλάτη (4–12 ετών)",
    "Booster χωρίς πλάτη (6–12 ετών)"
  ],
  "de": [
    "Kindersitz (1–4 Jahre)",
    "Sitzerhöhung mit Rückenlehne (4–12 Jahre)",
    "Sitzerhöhung ohne Rückenlehne (6–12 Jahre)"
  ],
  "fr": [
    "Siège enfant (1–4 ans)",
    "Rehausseur avec dossier (4–12 ans)",
    "Rehausseur sans dossier (6–12 ans)"
  ],
  "it": [
    "Seggiolino (1–4 anni)",
    "Rialzo con schienale (4–12 anni)",
    "Rialzo senza schienale (6–12 anni)"
  ],
  "es": [
    "Silla infantil (1–4 años)",
    "Elevador con respaldo (4–12 años)",
    "Elevador sin respaldo (6–12 años)"
  ],
  "he": [
    "מושב בטיחות לילד (גיל 1–4)",
    "בוסטר עם גב (גיל 4–12)",
    "בוסטר ללא גב (גיל 6–12)"
  ],
  "ar": [
    "مقعد طفل (1–4 سنوات)",
    "مقعد معزز بظهر (4–12 سنة)",
    "مقعد معزز دون ظهر (6–12 سنة)"
  ]
} as const;
export function bookingFormCopy(language: string) {
  const row = translations[language.split('-')[0] as keyof typeof translations] ?? translations.en;
  const [date, bookNow, sending, success, preview, pickup, addressPlaceholder, flight, requests, requestsPlaceholder, seats, freeSeats, infant, child, booster, luggage, luggageLimit, summary, again, required, invalidDate, invalidTime, seat, reference, failure, dropoff, vehicle, luggageCabin, luggageMedium, luggageLarge, luggageError, luggageSummaryText] = row;
  const [childSeat, backSeat, boosterSeat] = childSeatLabels[language.split("-")[0] as keyof typeof childSeatLabels] ?? childSeatLabels.en;
  return {childSeat, backSeat, boosterSeat, date, bookNow, sending, success, preview, pickup, addressPlaceholder, flight, requests, requestsPlaceholder, seats, freeSeats, infant, child, booster, luggage, luggageLimit, luggageCabin, luggageMedium, luggageLarge, luggageError, luggageSummary: (cabin: number, medium: number, large: number) => luggageSummaryText.replace('{{cabin}}', String(cabin)).replace('{{medium}}', String(medium)).replace('{{large}}', String(large)).replace('{{total}}', String(cabin + medium + large)), summary, again, required, invalidDate, invalidTime, seat, reference, failure, dropoff, vehicle};
}
