import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ProductGrid } from '@/components/features/shop/ProductGrid';
import { routing } from '@/i18n/routing';
import { catalog } from '@/lib/server/shop';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string | string[]; colour?: string | string[] }>;
};

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'nav' });
  return { title: t('shop') };
}

export default async function ShopPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const { category, colour } = await searchParams;
  const slug = Array.isArray(category) ? category[0] : category;
  const yarn = Array.isArray(colour) ? colour[0] : colour;
  const [t, categories, yarns] = await Promise.all([getTranslations('nav'), catalog.categories(), catalog.yarns()]);
  const preselected = categories.find((c) => c.slug === slug);

  return <ProductGrid as="h1" title={t('shop')} initialCategory={preselected?.id} initialColour={yarns.find((y) => y.id === yarn)?.id} />;
}
