import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { currencies } from '@nexs/config';
import { localize } from '@nexs/core';
import { SizeTable } from '@/components/features/info/InfoExtras';
import { ProductDetail } from '@/components/features/shop/ProductDetail';
import { Link } from '@/i18n/navigation';
import { ArrowIcon } from '@/components/ui/icons';
import { routing } from '@/i18n/routing';
import { catalog, shopperRegion } from '@/lib/server/shop';

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateStaticParams() {
  const sellable = await Promise.all(currencies.map(({ code }) => catalog.listing({ currency: code })));
  const slugs = new Set(sellable.flat().map((p) => p.slug));
  return routing.locales.flatMap((locale) => [...slugs].map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const product = await catalog.product(slug);
  if (!product) return {};
  const site = await getTranslations({ locale, namespace: 'site' });
  const name = localize(product.data.name, locale);
  const description = localize(product.data.description, locale);
  return {
    title: `${name} · ${site('title')}`,
    description,
    openGraph: { title: name, description, type: 'website' },
  };
}

export default async function ProductPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const { currency } = await shopperRegion();
  const product = await catalog.product(slug);
  const price = product?.priceIn(currency);
  if (!product || !price) notFound();

  const [t, categories] = await Promise.all([getTranslations('nav'), catalog.categories()]);
  const category = categories.find((c) => c.id === product.data.categoryId);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: localize(product.data.name, locale),
    description: localize(product.data.description, locale),
    sku: product.slug,
    material: localize(product.data.material, locale),
    offers: {
      '@type': 'Offer',
      priceCurrency: price.currency,
      price: price.toMajor(),
      availability: 'https://schema.org/PreOrder',
    },
  };

  return (
    <>
      <div className="wrap pt-6">
        <nav aria-label={t('main')} className="flex flex-wrap items-center gap-2 text-[.9rem] text-muted">
          <Link href="/shop" className="inline-flex items-center gap-2 no-underline hover:text-fg">
            <ArrowIcon className="size-4 rotate-180" />
            {t('shop')}
          </Link>
          {category ? (
            <>
              <span aria-hidden="true">/</span>
              <Link href={{ pathname: '/shop', query: { category: category.slug } }} className="no-underline hover:text-fg">
                {localize(category.name, locale)}
              </Link>
            </>
          ) : null}
        </nav>
      </div>
      <ProductDetail productId={product.id} sizeGuide={<SizeTable />} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
