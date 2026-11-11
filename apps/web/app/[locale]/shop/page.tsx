import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { currencies } from '@nexs/config';
import { localize } from '@nexs/core';
import { ProductGrid } from '@/components/features/shop/ProductGrid';
import { routing } from '@/i18n/routing';
import {
  absoluteUrl,
  breadcrumbJsonLd,
  buildPageMetadata,
  localePath,
  serializeJsonLd,
} from '@/lib/seo';
import { catalog } from '@/lib/server/shop';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string | string[]; colour?: string | string[] }>;
};

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const [seo, site] = await Promise.all([
    getTranslations({ locale, namespace: 'seo' }),
    getTranslations({ locale, namespace: 'site' }),
  ]);
  const title = seo('shop.title');
  const description = seo('shop.description');
  return {
    title,
    description,
    ...buildPageMetadata({
      title: `${title} · ${site('title')}`,
      description,
      locale,
      path: 'shop',
    }),
  };
}

export default async function ShopPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const { category, colour } = await searchParams;
  const slug = Array.isArray(category) ? category[0] : category;
  const yarn = Array.isArray(colour) ? colour[0] : colour;
  const [t, site, seo, categories, yarns, ...allByCurrency] = await Promise.all([
    getTranslations('nav'),
    getTranslations('site'),
    getTranslations('seo'),
    catalog.categories(),
    catalog.yarns(),
    ...currencies.map(({ code }) => catalog.listing({ currency: code })),
  ]);
  const preselected = categories.find((c) => c.slug === slug);
  const allProducts = [...new Map(allByCurrency.flat().map((p) => [p.id, p])).values()];

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: seo('shop.title'),
      description: seo('shop.description'),
      url: absoluteUrl(localePath(locale, 'shop')),
      inLanguage: locale,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: allProducts.length,
        itemListElement: allProducts.map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: localize(product.data.name, locale),
          url: absoluteUrl(localePath(locale, `shop/${product.slug}`)),
        })),
      },
    },
    breadcrumbJsonLd([
      { name: site('title'), path: localePath(locale) },
      { name: t('shop'), path: localePath(locale, 'shop') },
    ]),
  ];

  return (
    <>
      <ProductGrid
        as="h1"
        title={t('shop')}
        initialCategory={preselected?.id}
        initialColour={yarns.find((y) => y.id === yarn)?.id}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
    </>
  );
}
