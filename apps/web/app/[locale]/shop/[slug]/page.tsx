import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { brand, currencies } from '@nexs/config';
import { localize } from '@nexs/core';
import { SizeTable } from '@/components/features/info/InfoExtras';
import { ProductDetail } from '@/components/features/shop/ProductDetail';
import { Link } from '@/i18n/navigation';
import { ArrowIcon } from '@/components/ui/icons';
import { routing } from '@/i18n/routing';
import {
  absoluteUrl,
  breadcrumbJsonLd,
  buildPageMetadata,
  localePath,
  serializeJsonLd,
  siteUrl,
} from '@/lib/seo';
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
  const galleryImages = [
    ...product.data.colorways
      .filter((c): c is typeof c & { image: string } => Boolean(c.image))
      .map((c) => ({ url: c.image, alt: c.alt ? localize(c.alt, locale) : name })),
    ...product.data.images.map((img) => ({
      url: img.src,
      alt: localize(img.alt, locale),
    })),
  ];
  const uniqueImages = [...new Map(galleryImages.map((img) => [img.url, img])).values()];

  return {
    title: name,
    description,
    ...buildPageMetadata({
      title: `${name} · ${site('title')}`,
      description,
      locale,
      path: `shop/${slug}`,
      images: uniqueImages.length > 0 ? uniqueImages : undefined,
    }),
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

  const [t, site, categories] = await Promise.all([
    getTranslations('nav'),
    getTranslations('site'),
    catalog.categories(),
  ]);
  const category = categories.find((c) => c.id === product.data.categoryId);
  const name = localize(product.data.name, locale);
  const productPath = localePath(locale, `shop/${product.slug}`);
  const productUrl = absoluteUrl(productPath);
  const imageUrls = [
    ...new Set([
      ...product.data.colorways
        .map((c) => c.image)
        .filter((src): src is string => Boolean(src)),
      ...product.data.images.map((img) => img.src),
    ]),
  ].map((src) => absoluteUrl(src));

  const offers = currencies.flatMap(({ code }) => {
    const money = product.priceIn(code);
    return money
      ? [
          {
            '@type': 'Offer',
            priceCurrency: money.currency,
            price: money.toMajor(),
            availability: 'https://schema.org/PreOrder',
            itemCondition: 'https://schema.org/NewCondition',
            url: productUrl,
            seller: { '@id': `${siteUrl()}/#organization` },
          },
        ]
      : [];
  });

  const breadcrumbs = [
    { name: site('title'), path: localePath(locale) },
    { name: t('shop'), path: localePath(locale, 'shop') },
    ...(category
      ? [
          {
            name: localize(category.name, locale),
            path: `${localePath(locale, 'shop')}?category=${encodeURIComponent(category.slug)}`,
          },
        ]
      : []),
    { name, path: productPath },
  ];

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name,
      description: localize(product.data.description, locale),
      sku: product.slug,
      url: productUrl,
      ...(imageUrls.length > 0 ? { image: imageUrls } : {}),
      material: localize(product.data.material, locale),
      brand: { '@type': 'Brand', name: brand.name },
      ...(category ? { category: localize(category.name, locale) } : {}),
      offers: offers.length === 1 ? offers[0] : offers,
    },
    breadcrumbJsonLd(breadcrumbs),
  ];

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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
    </>
  );
}
