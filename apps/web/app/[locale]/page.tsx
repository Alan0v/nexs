import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CategoryRail } from '@/components/features/home/CategoryRail';
import { Hero } from '@/components/features/home/Hero';
import { ProcessSteps } from '@/components/features/home/ProcessSteps';
import { RailStory } from '@/components/features/home/RailStory';
import { StudioTeaser } from '@/components/features/home/StudioTeaser';
import { UspStrip } from '@/components/features/home/UspStrip';
import { YarnRail } from '@/components/features/home/YarnRail';
import { ProductGrid } from '@/components/features/shop/ProductGrid';
import { routing } from '@/i18n/routing';
import {
  buildPageMetadata,
  organizationJsonLd,
  serializeJsonLd,
  websiteJsonLd,
} from '@/lib/seo';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const [site, seo] = await Promise.all([
    getTranslations({ locale, namespace: 'site' }),
    getTranslations({ locale, namespace: 'seo' }),
  ]);
  const fullTitle = `${site('title')} — ${seo('home.title')}`;
  const description = seo('home.description');
  return {
    title: { absolute: fullTitle },
    description,
    ...buildPageMetadata({ title: fullTitle, description, locale, path: '' }),
  };
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, site, seo] = await Promise.all([
    getTranslations('listing'),
    getTranslations('site'),
    getTranslations('seo'),
  ]);
  const structuredData = [
    organizationJsonLd(site('description')),
    websiteJsonLd(locale, seo('home.description')),
  ];

  return (
    <>
      <Hero />
      <div className="pt-[clamp(40px,6vw,80px)]">
        <CategoryRail />
      </div>
      <ProductGrid title={t('title')} />
      <RailStory />
      <YarnRail />
      <StudioTeaser />
      <ProcessSteps />
      <UspStrip />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
    </>
  );
}
