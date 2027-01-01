import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, ChevronDown, Loader2, MessageCircle, Minus, Moon, Plus, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { bookingFormCopy } from '@/data/bookingFormCopy';
import { bookingGuidedCopy } from '@/data/bookingGuidedCopy';
import { bookingDefaults, bookingEndpoints, bookingFare, guidedDetailLines, piraeusGates, resolveBookingTrip, BOOKING_UNKNOWN, bookingServices, bookingReference, bookingEmailSubject, netlifyBookingBody, NetlifyPreviewError, nightBookingTime, bookingLuggageTotal, seatTypes, bookingSeatCounts, bookingSeatDescription, vehicleKeys, vehicleLabel, submitNetlifyBooking, transferBookingSchema, localDate, type BookingService, type SeatType } from '@/lib/transferBooking';
import type { BookingVehicle } from '@/data/homepageFares';
import { calculatorEmailUrl } from '@/lib/calculatorBooking';
import { trackBookingSubmitted } from '@/lib/bookingAnalytics';
import { linkPath } from '@/lib/languagePaths';
import { hostedImageUrl } from '@/lib/mediaUrl';
import { bookingNoticeCopy, bookingTooSoon, NOTICE_WHATSAPP_URL } from '@/lib/bookingNotice';
import CancellationPolicy from '@/components/CancellationPolicy';
import BookingDatePicker, { focusBookingDate } from '@/components/BookingDatePicker';
import { phoneCountries, phoneCountryLabels, internationalBookingPhone } from '@/data/phoneCountries';

import childSeatIcon from '@/assets/child-harness-icon.webp.asset.json';
import backSeatIcon from '@/assets/backed-booster-icon.webp.asset.json';
import boosterSeatIcon from '@/assets/backless-booster-icon.webp.asset.json';

const seatIcons = {child: childSeatIcon, back: backSeatIcon, booster: boosterSeatIcon};
const blankFields = {date: '', time: '', name: '', email: '', phone: '', pickup: '', dropoff: '', flight: '', ship: '', requests: ''};
const blankTrip = {flightUnknown: false, piraeusType: 'ship' as 'ship' | 'address', shipUnknown: false, gate: '', portUnknown: false};
const choiceClass = (active: boolean) => `border-primary/60 ${active ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'bg-background text-primary hover:bg-primary/10'}`;

export default function TransferBookingForm({hideChildSeats = false, initialService = bookingDefaults.service}: {hideChildSeats?: boolean; initialService?: BookingService}) {
  const {t, i18n} = useTranslation();
  const copy = bookingFormCopy(i18n.language);
  const guide = bookingGuidedCopy(i18n.language);
  const notice = bookingNoticeCopy(i18n.language);
  const [service, setService] = useState<BookingService>(initialService);
  const [vehicle, setVehicle] = useState<BookingVehicle>('vito');
  const [passengers, setPassengers] = useState(bookingDefaults.passengers);
  const [night, setNight] = useState(false);
  const [seats, setSeats] = useState<SeatType[]>([]);
  const [luggage, setLuggage] = useState({cabin: bookingDefaults.luggageCabin, medium: bookingDefaults.luggageMedium, large: bookingDefaults.luggageLarge});
  const luggageTotal = bookingLuggageTotal({luggageCabin: luggage.cabin, luggageMedium: luggage.medium, luggageLarge: luggage.large});
  const [luggageError, setLuggageError] = useState(false);
  const [phoneCountry, setPhoneCountry] = useState('GR');
  const selectedCountry = phoneCountries.find(item => item.country === phoneCountry) ?? phoneCountries[0];
  const countryNames = new Intl.DisplayNames([i18n.language], {type: 'region'});
  const countries = phoneCountries.map(item => ({...item, label: countryNames.of(item.country) ?? item.country})).sort((a, b) => a.label.localeCompare(b.label, i18n.language));
  const [fields, setFields] = useState(blankFields);
  const [trip, setTrip] = useState(blankTrip);
  const [noWhatsapp, setNoWhatsapp] = useState(false);
  const fullPhone = internationalBookingPhone(fields.phone, selectedCountry.dialCode, selectedCountry.country);
  const [honeypot, setHoneypot] = useState('');
  const [reference, setReference] = useState('');
  useEffect(() => {if (!reference) setReference(bookingReference());}, [reference]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'saved' | 'failed' | 'preview'>('idle');
  const total = bookingFare(service, passengers, night, vehicle);
  const tooSoon = bookingTooSoon(fields.date, fields.time);
  const ends = bookingEndpoints(service);
  const resolved = resolveBookingTrip({service, pickup: fields.pickup, dropoff: fields.dropoff, flight: fields.flight, ship: fields.ship, ...trip, gate: trip.gate as typeof piraeusGates[number] | '', noWhatsapp});
  const guidedLines = guidedDetailLines(resolved);
  const serviceLabel = t(`calc.services.${service}`);
  const seatCounts = bookingSeatCounts(seats);
  const seatCopy = {child: copy.childSeat, back: copy.backSeat, booster: copy.boosterSeat};
  const seatDescription = seatTypes.map(type => `${seatCopy[type]}: ${seatCounts[type]}`).join(', ');
  const summary = [
    [t('calc.selectService'), serviceLabel], [copy.vehicle, vehicleLabel(vehicle)], [copy.date, fields.date], [t('calc.pickupTime'), fields.time],
    [t('calc.passengers'), String(passengers)], [t('calc.nightRate'), t(night ? 'calc.email.yes' : 'calc.email.no')],
    [copy.pickup, resolved.pickupAddress], [copy.dropoff, resolved.dropoffAddress],
    [t('calc.email.price'), `€${total}`], [copy.seats, `${seats.length}${seatDescription ? ` — ${seatDescription}` : ''}`], [copy.luggage, copy.luggageSummary(luggage.cabin, luggage.medium, luggage.large)],
  ];
  const message = [t('calc.priceList.waMsg', {item: serviceLabel, price: `€${total}`}), ...summary.slice(1).map(([key, value]) => `${key}: ${value}`),
    `${t('chat.bookingName')}: ${fields.name}`, `${t('chat.bookingEmail')}: ${fields.email}`, `${t('chat.bookingPhone')}: ${fullPhone}`, guidedLines.whatsapp,
    ...guidedLines.trip, `${copy.flight}: ${resolved.flightShip}`, `${copy.requests}: ${fields.requests}`,
    ...(reference ? [`${copy.reference}: ${reference}`] : []),
  ].join('\n');
  const whatsappUrl = `https://wa.me/306949393700?text=${encodeURIComponent(message)}`;
  const emailDraft = new URL(calculatorEmailUrl({service: serviceLabel, passengers, night, total, time: fields.time}, t('calc.email', {returnObjects: true}) as Parameters<typeof calculatorEmailUrl>[1]));
  emailDraft.searchParams.set('body', message);
  const emailUrl = emailDraft.toString();
  const update = (key: keyof typeof fields, value: string) => {
    setFields(previous => ({...previous, [key]: value}));
    setErrors(previous => {const next = {...previous}; delete next[key]; return next;});
    if (key === 'time') setNight(nightBookingTime(value));
    if (status === 'failed' || status === 'preview') setStatus('idle');
  };
  const clearErrors = (...keys: string[]) => setErrors(previous => {const next = {...previous}; keys.forEach(key => delete next[key]); return next;});
  const updateTrip = (change: Partial<typeof blankTrip>, ...keys: string[]) => {
    setTrip(previous => ({...previous, ...change}));
    clearErrors(...keys);
    if (status === 'failed' || status === 'preview') setStatus('idle');
  };
  const selectLuggage = (key: keyof typeof luggage, count: number) => {
    const next = {...luggage, [key]: count};
    if (bookingLuggageTotal({luggageCabin: next.cabin, luggageMedium: next.medium, luggageLarge: next.large}) > 7) {setLuggageError(true); return;}
    setLuggage(next); setLuggageError(false);
  };
  // A new route asks different questions, so answers given for the previous one are dropped.
  const changeService = (next: BookingService) => {
    setService(next);
    setFields(previous => ({...previous, pickup: '', dropoff: '', flight: '', ship: ''}));
    setTrip(blankTrip);
    clearErrors('pickup', 'dropoff', 'flight', 'ship', 'gate');
  };
  const sideKeys = (side: 'pickup' | 'dropoff') => ends[side] === 'airport' ? ['flight'] : ends[side] === 'piraeus' && trip.piraeusType === 'ship' ? ['ship', 'gate'] : [side];
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    // Under 24 hours' notice nothing is sent: the customer is pointed to WhatsApp instead.
    if (bookingTooSoon(fields.date, fields.time)) {const box = document.getElementById('booking-notice'); box?.scrollIntoView?.({block: 'center'}); box?.focus(); return;}
    const parsed = transferBookingSchema.safeParse({...fields, ...trip, noWhatsapp, phone: fullPhone, service, vehicle, passengers, night, seats, luggage: luggageTotal, luggageCabin: luggage.cabin, luggageMedium: luggage.medium, luggageLarge: luggage.large});
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        const value = fields[key as keyof typeof fields];
        const port = (key === 'pickup' || key === 'dropoff') && ['rafina', 'lavrio'].includes(ends[key]);
        next[key] = key === 'flight' ? guide.errFlight : key === 'ship' ? guide.errShip : key === 'gate' ? guide.errGate : (key === 'pickup' || key === 'dropoff') && !port ? guide.errAddress : !value?.trim() ? copy.required : key === 'date' ? copy.invalidDate : key === 'time' ? copy.invalidTime : key === 'name' ? t('chat.bookingErrName') : key === 'email' ? t('chat.bookingErrEmail') : key === 'phone' ? t('chat.bookingErrPhone') : copy.required;
      }
      setErrors(next);
      const first = ['date', 'time', 'name', 'email', 'phone', ...sideKeys('pickup'), ...sideKeys('dropoff')].find(key => next[key]) ?? Object.keys(next)[0];
      if (first === 'date') focusBookingDate(); else document.getElementById(`booking-${first}`)?.focus();
      return;
    }
    if (honeypot) return;
    const bookingRef = reference || bookingReference();
    setReference(bookingRef); setErrors({}); setStatus('sending');
    try {
      await submitNetlifyBooking(netlifyBookingBody(parsed.data, bookingRef, serviceLabel, i18n.language, honeypot));
      setStatus('saved');
      trackBookingSubmitted({service, passengers, night, vehicle}, i18n.language);
    } catch (error) {setStatus(error instanceof NetlifyPreviewError ? 'preview' : 'failed');}
  }
  const input = (key: keyof typeof fields, name: string | undefined, label: string, type = 'text', required = true, placeholder?: string, maxLength = 300, helper?: string, disabled = false) => <div className="min-w-0">
    <label htmlFor={`booking-${key}`} className="block text-xs text-muted-foreground mb-1.5 md:mb-2">{label}{required && ' *'}</label>
    <Input id={`booking-${key}`} name={name} type={type} value={fields[key]} onChange={event => update(key, event.target.value)} onClick={type === 'time' ? event => {try {event.currentTarget.showPicker();} catch {/* ο δίαυλος μπορεί να είναι ήδη ανοιχτός */}} : undefined} required={required && !disabled} disabled={disabled} maxLength={maxLength} placeholder={placeholder} min={type === 'date' ? localDate() : undefined} autoComplete={['name', 'email'].includes(key) ? key : key === 'phone' ? 'tel' : 'off'} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `booking-${key}-error` : undefined} dir={['time', 'date', 'email', 'phone'].includes(key) ? 'ltr' : undefined} className={`h-10 md:h-11 min-w-0 ${errors[key] ? 'border-destructive' : ''}`} />
    {helper && <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{helper}</p>}
    {errors[key] && <p id={`booking-${key}-error`} role="alert" className="mt-1.5 text-xs text-destructive">{errors[key]}</p>}
  </div>;
  const checkbox = (id: string, checked: boolean, onChange: (checked: boolean) => void, label: string) => <label htmlFor={id} className="mt-2 flex min-h-6 cursor-pointer items-center gap-2 text-xs text-muted-foreground">
    <input id={id} type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} className="h-4 w-4 shrink-0 accent-primary" /><span>{label}</span>
  </label>;
  const endpoint = (side: 'pickup' | 'dropoff') => {
    const type = ends[side];
    const pick = side === 'pickup';
    const title = pick ? guide.pickupTitle : guide.dropoffTitle;
    if (type === 'airport') return <div data-endpoint="airport" data-side={side} className="space-y-3 min-w-0">
      <div><p className="block text-xs text-muted-foreground mb-1.5 md:mb-2">{title}</p><p data-testid={`booking-${side}-airport`} className="min-h-10 md:min-h-11 flex items-center rounded-md border border-input bg-muted/30 px-3 py-2 text-sm">{guide.airport}</p></div>
      <div>{input('flight', undefined, guide.flightLabel, 'text', true, guide.flightPlaceholder, 100, guide.flightHelp, trip.flightUnknown)}
        {checkbox('booking-flight-unknown', trip.flightUnknown, checked => updateTrip({flightUnknown: checked}, 'flight'), guide.flightUnknown)}</div>
    </div>;
    if (type === 'piraeus') return <div data-endpoint="piraeus" data-side={side} className="space-y-3 min-w-0">
      <div><p id={`booking-${side}-piraeus-label`} className="block text-xs text-muted-foreground mb-1.5 md:mb-2">{title}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="group" aria-labelledby={`booking-${side}-piraeus-label`}>{(['ship', 'address'] as const).map(key => <Button key={key} type="button" variant="outline" data-piraeus={key} aria-pressed={key === trip.piraeusType} onClick={() => updateTrip({piraeusType: key}, 'ship', 'gate', side)} className={`min-h-10 md:min-h-11 h-auto whitespace-normal px-3 py-2 ${choiceClass(key === trip.piraeusType)}`}>{key === 'ship' ? guide.piraeusShip : guide.piraeusAddress}</Button>)}</div>
      </div>
      {trip.piraeusType === 'ship' ? <>
        <div>{input('ship', undefined, guide.shipLabel, 'text', true, guide.shipPlaceholder, 100, undefined, trip.shipUnknown)}
          {checkbox('booking-ship-unknown', trip.shipUnknown, checked => updateTrip({shipUnknown: checked}, 'ship'), guide.shipUnknown)}</div>
        <div><label htmlFor="booking-gate" className="block text-xs text-muted-foreground mb-1.5 md:mb-2">{guide.gateLabel} *</label>
          <div className="relative"><select id="booking-gate" value={trip.gate} onChange={event => updateTrip({gate: event.target.value}, 'gate')} required aria-invalid={Boolean(errors.gate)} aria-describedby={errors.gate ? 'booking-gate-error' : undefined} className={`appearance-none w-full h-10 md:h-11 min-w-0 rounded-md bg-background border ps-3 pe-10 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${errors.gate ? 'border-destructive' : 'border-input'}`}>
            <option value="">{guide.gatePlaceholder}</option>
            {piraeusGates.map((gate, index) => <option key={gate} value={gate}>{gate === BOOKING_UNKNOWN ? guide.unknown : index === 10 ? `E11 – ${guide.gateE11}` : index === 11 ? `E12 – ${guide.gateE12}` : gate}</option>)}
          </select><ChevronDown className="pointer-events-none absolute end-3 top-3 md:top-3.5 w-4 h-4 text-primary" /></div>
          <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{guide.gateHelp}</p>
          {errors.gate && <p id="booking-gate-error" role="alert" className="mt-1.5 text-xs text-destructive">{errors.gate}</p>}
        </div>
      </> : input(side, undefined, pick ? guide.piraeusPickup : guide.piraeusDropoff, 'text', true, guide.piraeusPlaceholder, 300, guide.piraeusHelp)}
    </div>;
    if (type === 'rafina' || type === 'lavrio') return <div data-endpoint={type} data-side={side} className="min-w-0">
      {input(side, undefined, guide[`${type}Label`], 'text', true, guide[`${type}Placeholder`], 300, undefined, trip.portUnknown)}
      {checkbox('booking-port-unknown', trip.portUnknown, checked => updateTrip({portUnknown: checked}, side), guide.shipUnknown)}
    </div>;
    if (type === 'tourDropoff') return <div data-endpoint="tour-dropoff" data-side={side} className="min-w-0">{input(side, undefined, guide.tourDropoff, 'text', false, guide.addressPlaceholder, 300, guide.tourDropoffHelp)}</div>;
    return <div data-endpoint="address" data-side={side} className="min-w-0">{input(side, undefined, pick ? guide.addressPickup : guide.addressDropoff, 'text', true, guide.addressPlaceholder, 300, guide.addressHelp)}</div>;
  };
  const numericButtons = (name: string, count: number, selected: number, onSelect: (number: number) => void, grid: string) => <div className={`grid ${grid} gap-2 mt-3`} role="group" aria-label={name}>
    {Array.from({length: count}, (_, number) => <Button key={number} type="button" variant="outline" aria-pressed={number === selected} onClick={() => onSelect(number)} className={`h-10 border-primary/60 ${number === selected ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'bg-background text-primary hover:bg-primary/10'}`}>{number}</Button>)}
  </div>;
  return <div data-transfer-booking className="max-w-2xl mx-auto">
    {status === 'saved' ? <div role="status" className="border border-primary/40 rounded-lg p-6 md:p-8">
      <CheckCircle2 className="w-10 h-10 text-primary mb-4" />
      <p className="font-display text-xl leading-relaxed mb-6">{notice.received}<span className="block mt-3">{copy.success.replace('{{reference}}', reference)}</span></p>
      <h3 className="text-xs text-primary uppercase tracking-wider mb-3">{copy.summary}</h3>
      <dl className="space-y-3 text-sm">{summary.map(([key, value]) => <div key={key} className="flex flex-wrap justify-between gap-2 border-b border-border pb-2"><dt className="text-muted-foreground">{key}</dt><dd className="break-words"><bdi>{value}</bdi></dd></div>)}</dl>
      <Button variant="outline" className="mt-6 w-full" onClick={() => {setStatus('idle'); setReference(''); setFields(blankFields); setTrip(blankTrip); setNoWhatsapp(false); setSeats([]); setLuggage({cabin: 0, medium: 0, large: 0}); setLuggageError(false); setNight(false); setPassengers(2); setVehicle('vito');}}>{copy.again}</Button>
    </div> : <form name="booking" method="POST" data-netlify="true" netlify-honeypot="bot-field" onSubmit={submit} noValidate className="space-y-3 md:space-y-5" aria-label={t('chat.bookingTitle')}>
      <input type="hidden" name="form-name" value="booking" />
      <input type="hidden" name="subject" value={bookingEmailSubject(reference, service)} />
      <p hidden aria-hidden="true"><label>Leave this empty <input name="bot-field" value={honeypot} onChange={event => setHoneypot(event.target.value)} tabIndex={-1} autoComplete="off" /></label></p>
      <input type="hidden" name="vehicle" value={vehicleLabel(vehicle)} /><input type="hidden" name="passengers" value={passengers} /><input type="hidden" name="night-rate" value={night ? 'Yes' : 'No'} /><input type="hidden" name="total-price" value={`€${total}`} />
      {seatTypes.map(type => <input key={type} type="hidden" name={`child-seat-${type}`} value={seatCounts[type]} />)}
      <input type="hidden" name="child-seats" value={seats.length} /><input type="hidden" name="child-seat-types" value={bookingSeatDescription(seats)} />
      <input type="hidden" name="luggage" value={luggageTotal} /><input type="hidden" name="luggage-cabin" value={luggage.cabin} /><input type="hidden" name="luggage-medium" value={luggage.medium} /><input type="hidden" name="luggage-large" value={luggage.large} /><input type="hidden" name="booking-reference" value={reference} /><input type="hidden" name="date" value={fields.date} /><input type="hidden" name="language" value={i18n.language} />
      <input type="hidden" name="pickup-address" value={resolved.pickupAddress} /><input type="hidden" name="dropoff-address" value={resolved.dropoffAddress} /><input type="hidden" name="flight-ship" value={resolved.flightShip} />
      <input type="hidden" name="piraeus-location-type" value={resolved.piraeusLocationType} /><input type="hidden" name="piraeus-gate" value={resolved.piraeusGate} /><input type="hidden" name="flight-number" value={resolved.flightNumber} /><input type="hidden" name="ship-name" value={resolved.shipName} /><input type="hidden" name="no-whatsapp" value={noWhatsapp ? 'Yes' : 'No'} />
      <fieldset disabled={status === 'sending'} className="space-y-3 md:space-y-5 min-w-0">
        <div><label htmlFor="booking-service" className="block text-xs text-muted-foreground mb-1.5 md:mb-2">{t('calc.selectService')}</label>
          <div className="relative"><select id="booking-service" name="service" className="appearance-none w-full h-10 md:h-11 min-w-0 rounded-md bg-background border border-input ps-3 pe-10 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" value={service} onChange={event => changeService(event.target.value as BookingService)}>{bookingServices.map(key => <option value={key} key={key}>{t(`calc.services.${key}`)}</option>)}</select><ChevronDown className="pointer-events-none absolute end-3 top-3 md:top-3.5 w-4 h-4 text-primary" /></div>
        </div>
        <div><p id="booking-vehicle-label" className="block text-xs text-muted-foreground mb-1.5 md:mb-2">{copy.vehicle}</p>
          <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="booking-vehicle-label" dir="ltr">{vehicleKeys.map(key => <Button key={key} type="button" variant="outline" data-vehicle={key} aria-pressed={key === vehicle} onClick={() => setVehicle(key)} className={`h-10 md:h-11 border-primary/60 ${key === vehicle ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'bg-background text-primary hover:bg-primary/10'}`}>{vehicleLabel(key)}</Button>)}</div>
        </div>
        <div className="border-y border-border py-3 md:py-4 space-y-3 md:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">{t('calc.passengers')}</p><p className="text-[11px] text-muted-foreground mt-1">{vehicle === 'vclass' ? t('calc.maxPax').replace('Vito VIP', 'V-Class VIP') : t('calc.maxPax')}</p></div>
            <div className="flex items-center gap-3"><Button type="button" variant="outline" size="icon" disabled={passengers <= 1} onClick={() => setPassengers(value => value - 1)} aria-label={t('seoUi.uiTranslations.Decrease passengers')} className="text-primary border-primary/50"><Minus /></Button><output className="font-display text-2xl w-8 text-center" aria-live="polite">{passengers}</output><Button type="button" variant="outline" size="icon" disabled={passengers >= 7} onClick={() => setPassengers(value => value + 1)} aria-label={t('seoUi.uiTranslations.Increase passengers')} className="text-primary border-primary/50"><Plus /></Button></div>
          </div>
          <p className="truncate text-[10px] leading-4 text-muted-foreground" title={t('calc.groupNote')}>{t('calc.groupNote')}</p>
          <div className="flex items-center justify-between gap-4"><span className="text-xs text-muted-foreground flex items-start gap-2"><Moon className="text-primary w-4 h-4 shrink-0" />{t('calc.nightRate').replace(/00:00\s*[–-]\s*05:00/, '\u206600:00–05:00\u2069').replace('+€20', '\u2066+€20\u2069')}</span><Button type="button" role="switch" aria-checked={night} aria-label={t('calc.nightRate')} onClick={() => setNight(value => !value)} className={`relative h-6 w-12 p-0 rounded-full shrink-0 ${night ? 'bg-primary' : 'bg-muted hover:bg-muted/80'}`}><span className={`absolute top-0.5 start-0.5 h-5 w-5 rounded-full bg-foreground transition-transform ${night ? 'translate-x-6 rtl:-translate-x-6' : ''}`} /></Button></div>
        </div>
        <div className="grid grid-cols-2 gap-3 min-w-0"><BookingDatePicker value={fields.date} onChange={value => update('date', value)} label={copy.date} language={i18n.language} error={errors.date} />{input('time', 'time', t('calc.pickupTime'), 'time')}</div>
        {tooSoon && <div id="booking-notice" role="alert" tabIndex={-1} className="rounded-md border border-primary/60 bg-primary/5 px-4 py-3 text-sm leading-relaxed">
          <p>{notice.tooSoon}</p>
          <Button asChild variant="outline" className="mt-3 w-full min-h-11 h-auto whitespace-normal px-4 py-3 border-primary text-primary hover:bg-primary/10 hover:text-primary"><a href={NOTICE_WHATSAPP_URL} target="_blank" rel="noopener noreferrer"><MessageCircle />WhatsApp</a></Button>
        </div>}
        <div className="border border-primary/60 rounded-md px-4 py-3 md:px-5 md:py-5 text-center bg-primary/5" aria-live="polite" aria-atomic="true">
          <p className="font-display text-4xl md:text-5xl font-bold text-primary leading-none"><bdi>€{total}</bdi></p><p className="mt-2 text-[11px] text-muted-foreground">{t('calc.fixedPrice')} · {t('calc.perVehicle')}</p>{night && <p className="mt-2 text-xs text-primary">{t('calc.nightIncluded')}</p>}
        </div>
        {input('name', 'name', t('chat.bookingName'), 'text', true, undefined, 200)}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{input('email', 'email', t('chat.bookingEmail'), 'email', true, undefined, 200)}<div className="min-w-0">
          <label htmlFor="booking-phone" className="block text-xs text-muted-foreground mb-1.5 md:mb-2">{guide.phoneLabel} *</label>
          <div className="flex min-w-0 gap-1.5" dir="ltr">
            <div className="relative w-20 md:w-24 shrink-0 rounded-md focus-within:ring-2 focus-within:ring-ring">
              <select id="booking-phone-country" aria-label={phoneCountryLabels[i18n.language.split('-')[0]] ?? phoneCountryLabels.en} value={phoneCountry} onChange={event => setPhoneCountry(event.target.value)} className="absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer" autoComplete="tel-country-code">
                {countries.map(item => <option key={item.country} value={item.country}>{item.label} ({item.dialCode})</option>)}
              </select>
              <div className="h-10 md:h-11 flex items-center gap-1 rounded-md border border-input bg-background px-2 text-xs" aria-hidden="true"><span className="min-w-0 flex-1">{selectedCountry.dialCode}</span><ChevronDown className="w-3 h-3 shrink-0 text-primary" /></div>
            </div>
            <Input id="booking-phone" name="phone" type="tel" inputMode="tel" value={fields.phone} onChange={event => update('phone', event.target.value)} required maxLength={50} autoComplete="tel-national" placeholder="…" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'booking-phone-error' : undefined} className={`h-10 md:h-11 min-w-0 flex-1 px-2 ${errors.phone ? 'border-destructive' : ''}`} />
          </div>
          {errors.phone && <p id="booking-phone-error" role="alert" className="mt-1.5 text-xs text-destructive">{errors.phone}</p>}
          {checkbox('booking-no-whatsapp', noWhatsapp, setNoWhatsapp, guide.noWhatsapp)}
        </div></div>
        {endpoint('pickup')}
        {endpoint('dropoff')}
        <div className="pt-2"><h3 className="font-display text-lg">{copy.seats}</h3><p className="text-xs text-primary mt-1">{copy.freeSeats}</p>
          {seatTypes.map(type => <div key={type} className="mt-4 flex items-start gap-3" dir="ltr">
            <img src={hostedImageUrl(seatIcons[type].url)} alt="" width={44} height={48} loading="lazy" decoding="async" className="w-11 h-12 shrink-0 self-end translate-y-1 object-contain" />
            <div className="min-w-0 flex-1" dir={['he', 'ar'].includes(i18n.language.split('-')[0]) ? 'rtl' : 'ltr'}><p className="text-xs text-muted-foreground">{seatCopy[type]}</p>
              {numericButtons(seatCopy[type], 5, seatCounts[type], count => setSeats(previous => [...previous.filter(seat => seat !== type), ...Array<SeatType>(count).fill(type)]), 'grid-cols-5')}
            </div>
          </div>)}
        </div>
        <div className="pt-2"><h3 className="font-display text-lg">{copy.luggage}</h3><p className="text-xs text-muted-foreground mt-1">{copy.luggageLimit}</p>
          {([['cabin', copy.luggageCabin], ['medium', copy.luggageMedium], ['large', copy.luggageLarge]] as const).map(([key, label]) => <div key={key} className="mt-4"><p className="text-xs text-muted-foreground">{label}</p>{numericButtons(label, 8, luggage[key], count => selectLuggage(key, count), 'grid-cols-4 sm:grid-cols-8')}</div>)}
          {luggageError && <p role="alert" className="mt-2 text-xs text-destructive">{copy.luggageError}</p>}
        </div>
        <div><label htmlFor="booking-requests" className="block text-xs text-muted-foreground mb-1.5 md:mb-2">{copy.requests}</label><textarea id="booking-requests" name="special-requests" value={fields.requests} onChange={event => update('requests', event.target.value)} maxLength={2000} rows={3} placeholder={copy.requestsPlaceholder} className="w-full rounded-md bg-background border border-input px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" /></div>
        {status === 'preview' && <p role="alert" className="text-sm text-primary leading-relaxed">{copy.preview}</p>}{status === 'failed' && <p role="alert" className="text-sm text-destructive">{copy.failure}</p>}
        <div className="space-y-3 pt-2">
          <Button type="submit" disabled={status === 'sending'} className="w-full min-h-12 h-auto whitespace-normal px-4 py-3 font-bold">{status === 'sending' && <Loader2 className="animate-spin" />}{status === 'sending' ? copy.sending : copy.bookNow}</Button>
          <Button asChild variant="outline" className="w-full min-h-11 h-auto whitespace-normal px-4 py-3 border-primary text-primary hover:bg-primary/10 hover:text-primary"><a href={whatsappUrl} target="_blank" rel="noopener noreferrer"><MessageCircle />{t('calc.bookWhatsapp')}</a></Button>
          <Button asChild variant="outline" className="w-full min-h-11 h-auto whitespace-normal px-4 py-3 border-foreground/20 text-foreground hover:bg-foreground/10"><a href={emailUrl}><Mail />{t('calc.bookEmail')}</a></Button>
        </div>
      </fieldset>
      <div className="flex flex-wrap justify-center items-center gap-x-4 gap-y-2 text-[10px] text-muted-foreground">
        {(t('calc.includes', {returnObjects: true}) as string[]).slice(0, -1).map(item => <span key={item}><span className="text-primary">✓</span> {item}</span>)}
        {!hideChildSeats && <a href={linkPath('/child-seats', i18n.language)} className="text-primary underline underline-offset-2"><span aria-hidden="true">✓</span> {t('calc.childSeatsLink')}</a>}
        <a href={`https://wa.me/306949393700?text=${encodeURIComponent(t('calc.askOtherMsg'))}`} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">✉ {t('calc.askOther')}</a>
      </div>
      <div className="text-center"><CancellationPolicy /></div>
    </form>}
  </div>;
}
