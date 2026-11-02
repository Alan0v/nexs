import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CategoryRail } from '@/components/features/home/CategoryRail';
import { Hero } from '@/components/features/home/Hero';
import { ProcessSteps } from '@/components/features/home/ProcessSteps';
import { StudioTeaser } from '@/components/features/home/StudioTeaser';
import { UspStrip } from '@/components/features/home/UspStrip';
import { ProductGrid } from '@/components/features/shop/ProductGrid';
import { routing } from '@/i18n/routing';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations('listing');

  return (
    <>
      <Hero />
      <CategoryRail />
      <ProductGrid title={t('title')} />
      <StudioTeaser />
      <ProcessSteps />
      <UspStrip />
    </>
  );
}
