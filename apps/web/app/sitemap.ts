import type { MetadataRoute } from 'next';
import { currencies, DEFAULT_LOCALE, type LocaleCode } from '@nexs/config';
import { routing } from '@/i18n/routing';
import { INFO_SLUGS } from '@/lib/info-pages';
import { absoluteUrl, localePath } from '@/lib/seo';
import { catalog } from '@/lib/server/shop';

function alternatesFor(path: string): Record<string, string> {
  const entries = routing.locales.map((locale) => [locale, absoluteUrl(localePath(locale, path))]);
  entries.push(['x-default', absoluteUrl(localePath(DEFAULT_LOCALE, path))]);
  return Object.fromEntries(entries);
}

function localizedEntries(
  path: string,
  options: { changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number },
): MetadataRoute.Sitemap {
  const languages = alternatesFor(path);
  return routing.locales.map((locale: LocaleCode) => ({
    url: absoluteUrl(localePath(locale, path)),
    changeFrequency: options.changeFrequency,
    priority: options.priority,
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const byCurrency = await Promise.all(currencies.map(({ code }) => catalog.listing({ currency: code })));
  const productSlugs = [...new Set(byCurrency.flat().map((product) => product.slug))];

  return [
    ...localizedEntries('', { changeFrequency: 'weekly', priority: 1.0 }),
    ...localizedEntries('shop', { changeFrequency: 'daily', priority: 0.9 }),
    ...localizedEntries('studio', { changeFrequency: 'monthly', priority: 0.8 }),
    ...productSlugs.flatMap((slug) =>
      localizedEntries(`shop/${slug}`, { changeFrequency: 'weekly', priority: 0.8 }),
    ),
    ...INFO_SLUGS.flatMap((slug) =>
      localizedEntries(slug, {
        changeFrequency: 'monthly',
        priority: slug === 'privacy' || slug === 'terms' ? 0.3 : 0.6,
      }),
    ),
  ];
}
