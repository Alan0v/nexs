import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CategoryRail } from '@/components/features/home/CategoryRail';
import { Hero } from '@/components/features/home/Hero';
import { ProcessSteps } from '@/components/features/home/ProcessSteps';
import { RailStory } from '@/components/features/home/RailStory';
import { StudioTeaser } from '@/components/features/home/StudioTeaser';
import { Ticker } from '@/components/features/home/Ticker';
import { UspStrip } from '@/components/features/home/UspStrip';
import { YarnRail } from '@/components/features/home/YarnRail';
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
      <Ticker />
      <div className="pt-[clamp(40px,6vw,80px)]">
        <CategoryRail />
      </div>
      <ProductGrid title={t('title')} />
      <RailStory />
      <YarnRail />
      <StudioTeaser />
      <ProcessSteps />
      <UspStrip />
    </>
  );
}
