import 'server-only';
import type { LocaleCode } from '@nexs/config';

/** The help and legal pages, in footer order. Each is `/[locale]/[slug]`. */
export const INFO_SLUGS = ['about', 'size-guide', 'care', 'delivery', 'faq', 'contact', 'privacy', 'terms'] as const;
export type InfoSlug = (typeof INFO_SLUGS)[number];

export type InfoSection = { heading: string; paragraphs?: string[]; items?: string[] };

export type InfoPage = {
  title: string;
  description: string;
  lead: string;
  /** Holds placeholder facts (times, rates, legal wording) the shop still has to confirm. */
  draft?: boolean;
  sections: InfoSection[];
};

export const isInfoSlug = (value: string): value is InfoSlug => (INFO_SLUGS as readonly string[]).includes(value);

/**
 * Long-form page text lives in `content/pages/<locale>.json`, not the message files: those are
 * sent to the browser on every page, and this text is only needed by the page that shows it.
 */
export async function loadInfoPage(locale: LocaleCode, slug: InfoSlug): Promise<InfoPage> {
  const pages = (await import(`@/content/pages/${locale}.json`)).default as Record<InfoSlug, InfoPage>;
  return pages[slug];
}
