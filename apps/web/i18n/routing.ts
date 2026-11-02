import { defineRouting } from 'next-intl/routing';
import { DEFAULT_LOCALE, localeCodes } from '@nexs/config';

export const routing = defineRouting({
  locales: localeCodes,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'always',
});
