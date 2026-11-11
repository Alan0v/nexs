import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { StudioFlow } from '@/components/features/studio/flow/StudioFlow';
import { routing } from '@/i18n/routing';
import {
  absoluteUrl,
  breadcrumbJsonLd,
  buildPageMetadata,
  localePath,
  serializeJsonLd,
  siteUrl,
} from '@/lib/seo';
import { patternMode } from '@/lib/server/shop';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ from?: string | string[]; step?: string | string[] }>;
};

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const [seo, site] = await Promise.all([
    getTranslations({ locale, namespace: 'seo' }),
    getTranslations({ locale, namespace: 'site' }),
  ]);
  const title = seo('studio.title');
  const description = seo('studio.description');
  return {
    title,
    description,
    ...buildPageMetadata({
      title: `${title} · ${site('title')}`,
      description,
      locale,
      path: 'studio',
    }),
  };
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function StudioPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [seo, site, flow] = await Promise.all([
    getTranslations('seo'),
    getTranslations('site'),
    getTranslations('studioFlow'),
  ]);
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `${site('title')} — ${seo('studio.title')}`,
      description: seo('studio.description'),
      url: absoluteUrl(localePath(locale, 'studio')),
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Web',
      inLanguage: locale,
      provider: { '@id': `${siteUrl()}/#organization` },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
    breadcrumbJsonLd([
      { name: site('title'), path: localePath(locale) },
      { name: flow('eyebrow'), path: localePath(locale, 'studio') },
    ]),
  ];

  // The design lives in the browser, so the server only passes along where the shopper wants to start.
  const { from, step } = await searchParams;
  return (
    <>
      <StudioFlow from={first(from)} step={first(step)} patternMode={patternMode} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
    </>
  );
}
