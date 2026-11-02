import { resolveIntlLocale, type LocaleCode } from '@nexs/config';

/**
 * Format numbers through this, not next-intl's `format.number`: that one uses the raw locale
 * (`ckb`), which Node has data for and most browsers do not, so server and browser disagree.
 */
export function formatCount(value: number, locale: LocaleCode): string {
  return new Intl.NumberFormat(resolveIntlLocale(locale), { numberingSystem: 'latn', useGrouping: true }).format(value);
}
