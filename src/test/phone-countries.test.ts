import {describe, expect, it} from 'vitest';
import {phoneCountries, internationalBookingPhone} from '@/data/phoneCountries';

describe('booking phone countries', () => {
  it('includes calling codes for Greece, UK, US, Germany and Israel', () => {
    for (const [country, dialCode] of [['GR', '+30'], ['GB', '+44'], ['US', '+1'], ['DE', '+49'], ['IL', '+972']]) {
      expect(phoneCountries.find(item => item.country === country)?.dialCode).toBe(dialCode);
    }
  });
  it('adds the selected calling prefix to a national number', () => {
    expect(internationalBookingPhone('06901234567', '+30', 'GR')).toBe('+30 6901234567');
  });
  it('does not duplicate a pasted international prefix', () => {
    expect(internationalBookingPhone('+44 7700 900123', '+30', 'GR')).toBe('+44 7700 900123');
    expect(internationalBookingPhone('0044 7700 900123', '+30', 'GR')).toBe('+44 7700 900123');
  });
  it('preserves the leading zero for Italian numbers', () => {
    expect(internationalBookingPhone('06 12345678', '+39', 'IT')).toBe('+39 06 12345678');
  });
  it('keeps an empty phone empty for required-field validation', () => {
    expect(internationalBookingPhone(' ', '+30', 'GR')).toBe('');
  });
});