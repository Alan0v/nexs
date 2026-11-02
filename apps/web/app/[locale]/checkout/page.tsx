import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CheckoutView } from '@/components/features/checkout/CheckoutView';
import { routing } from '@/i18n/routing';
import { shopperRegion } from '@/lib/server/shop';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'checkout' });
  return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function CheckoutPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, region] = await Promise.all([getTranslations('checkout'), shopperRegion()]);

  return (
    <div className="wrap pt-[clamp(24px,4vw,48px)] pb-[clamp(48px,7vw,96px)]">
      <h1 className="mb-[clamp(20px,3vw,36px)] text-[clamp(2rem,4vw,3.2rem)] leading-none">{t('title')}</h1>
      <CheckoutView regionId={region.id} />
    </div>
  );
}
