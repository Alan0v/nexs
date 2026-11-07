import { resolveIntlLocale, type LocaleCode } from '@nexs/config';

/**
 * Format numbers through this, not next-intl's `format.number`: that one uses the raw locale
 * (`ckb`), which Node has data for and most browsers do not, so server and browser disagree.
 */
export function formatCount(value: number, locale: LocaleCode): string {
  return new Intl.NumberFormat(resolveIntlLocale(locale), { numberingSystem: 'latn', useGrouping: true }).format(value);
}

/**
 * A calendar date (Gregorian, Latin digits) in the locale's fixed Intl tag. Order pages render on
 * the server only, so the server's time zone is the one dates are read in; no time of day is shown
 * because that would make the zone matter.
 */
export function formatDate(value: string | Date, locale: LocaleCode): string {
  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    calendar: 'gregory',
    numberingSystem: 'latn',
    dateStyle: 'medium',
  }).format(new Date(value));
}

/** A short day-and-month range, such as "18–26 Nov", for estimates that are only ever days ahead. */
export function formatDayRange(from: Date, to: Date, locale: LocaleCode): string {
  return new Intl.DateTimeFormat(resolveIntlLocale(locale), { calendar: 'gregory', numberingSystem: 'latn', day: 'numeric', month: 'short' }).formatRange(from, to);
}
