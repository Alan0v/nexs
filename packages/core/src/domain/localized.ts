import { z } from 'zod';
import type { LocaleCode } from '@nexs/config';

/** Text in every shop language. English is required; the others fall back to it. */
export const localizedTextSchema = z.object({
  en: z.string().min(1),
  tr: z.string().min(1).optional(),
  ar: z.string().min(1).optional(),
  ckb: z.string().min(1).optional(),
  kmr: z.string().min(1).optional(),
});
export type LocalizedText = z.infer<typeof localizedTextSchema>;

export function localize(text: LocalizedText, locale: LocaleCode): string {
  return text[locale] ?? text.en;
}
