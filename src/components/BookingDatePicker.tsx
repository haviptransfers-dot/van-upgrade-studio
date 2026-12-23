import { useState } from 'react';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { arSA, de, el, enGB, es, fr, he, it } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { localDate } from '@/lib/transferBooking';

// Phone and desktop render different date controls; focus whichever one is on screen.
export function focusBookingDate() {
  const controls = ['booking-date-mobile', 'booking-date'].map(id => document.getElementById(id));
  (controls.find(control => control?.getClientRects().length) ?? controls[1])?.focus();
}

const locales = { en: enGB, el, de, es, fr, he, it, ar: arSA };

export default function BookingDatePicker({ value, onChange, label, language, error }: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  language: string;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const today = new Date(`${localDate()}T00:00:00`);
  const selected = value ? new Date(`${value}T00:00:00`) : undefined;
  const lang = language.split('-')[0];
  const locale = locales[lang as keyof typeof locales] ?? enGB;
  const display = selected ? format(selected, 'dd/MM/yyyy') : label;
  const accessibleDate = selected ? `${label}: ${new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', year: 'numeric' }).format(selected)}` : label;
  const errorId = error ? 'booking-date-error' : undefined;

  return <div className="min-w-0">
    <label htmlFor="booking-date" className="hidden md:block text-xs text-muted-foreground mb-2">{label} *</label>
    <label htmlFor="booking-date-mobile" className="block md:hidden text-xs text-muted-foreground mb-1.5">{label} *</label>
    <Input id="booking-date-mobile" type="date" value={value} onChange={event => onChange(event.target.value)} required min={localDate()} aria-invalid={Boolean(error)} aria-describedby={errorId} dir="ltr" className={`md:hidden h-10 min-w-0 ${error ? 'border-destructive' : ''}`} />
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id="booking-date" type="button" variant="outline" aria-label={accessibleDate} aria-describedby={errorId} className={`hidden md:flex h-11 w-full min-w-0 justify-between px-3 font-normal bg-background ${error ? 'border-destructive' : 'border-input'} ${value ? 'text-foreground' : 'text-muted-foreground'}`}>
          <span className="truncate" dir={value ? 'ltr' : undefined}>{display}</span><CalendarIcon className="h-4 w-4 shrink-0 text-primary" />
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label={label} className="w-auto p-0 pointer-events-auto" align="start">
        <Calendar mode="single" locale={locale} dir={['ar', 'he'].includes(lang) ? 'rtl' : 'ltr'} selected={selected} defaultMonth={selected ?? today} disabled={{ before: today }} onSelect={date => {
          if (!date) return;
          onChange(localDate(date));
          setOpen(false);
        }} initialFocus className="p-3 pointer-events-auto" />
      </PopoverContent>
    </Popover>
    {error && <p id="booking-date-error" role="alert" className="mt-1.5 text-xs text-destructive">{error}</p>}
  </div>;
}