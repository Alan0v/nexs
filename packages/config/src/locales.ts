import { z } from 'zod';

export const localeCodeSchema = z.enum(['en', 'tr', 'ar', 'ckb', 'kmr']);
export type LocaleCode = z.infer<typeof localeCodeSchema>;

export const localeSchema = z.object({
  code: localeCodeSchema,
  dir: z.enum(['ltr', 'rtl']),
  nativeName: z.string().min(1),
  script: z.enum(['latin', 'arabic']),
  /**
   * The one Intl tag used for number/date formatting. It is fixed, never probed at runtime:
   * Node has `ckb` data but most browsers do not, and probing made server and browser
   * format prices differently (a hydration mismatch). Pick tags every runtime has.
   */
  intl: z.string().min(1),
});
export type LocaleConfig = z.infer<typeof localeSchema>;

export const DEFAULT_LOCALE: LocaleCode = 'en';

export const locales: readonly LocaleConfig[] = z.array(localeSchema).parse([
  { code: 'en', dir: 'ltr', nativeName: 'English', script: 'latin', intl: 'en' },
  { code: 'tr', dir: 'ltr', nativeName: 'Türkçe', script: 'latin', intl: 'tr' },
  { code: 'ar', dir: 'rtl', nativeName: 'العربية', script: 'arabic', intl: 'ar' },
  { code: 'ckb', dir: 'rtl', nativeName: 'کوردی (سۆرانی)', script: 'arabic', intl: 'ar-IQ' },
  { code: 'kmr', dir: 'ltr', nativeName: 'Kurdî (Kurmancî)', script: 'latin', intl: 'tr' },
]);

export const localeCodes = locales.map((l) => l.code) as [LocaleCode, ...LocaleCode[]];

export function isLocaleCode(value: unknown): value is LocaleCode {
  return localeCodeSchema.safeParse(value).success;
}

export function getLocale(code: LocaleCode): LocaleConfig {
  const found = locales.find((l) => l.code === code);
  if (!found) throw new Error(`Unknown locale: ${code}`);
  return found;
}

export function isRtl(code: LocaleCode): boolean {
  return getLocale(code).dir === 'rtl';
}

/** The Intl tag for formatting. Same answer on server and browser (see `intl`). */
export function resolveIntlLocale(code: LocaleCode): string {
  return getLocale(code).intl;
}
