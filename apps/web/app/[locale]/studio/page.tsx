import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { StudioFlow } from '@/components/features/studio/flow/StudioFlow';
import { routing } from '@/i18n/routing';
import { patterns } from '@/lib/server/shop';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ from?: string | string[]; step?: string | string[] }>;
};

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const [t, site] = await Promise.all([getTranslations({ locale, namespace: 'studioFlow' }), getTranslations({ locale, namespace: 'site' })]);
  return { title: `${t('eyebrow')} · ${site('title')}` };
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function StudioPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  // The design lives in the browser, so the server only passes along where the shopper wants to start.
  const { from, step } = await searchParams;
  return <StudioFlow from={first(from)} step={first(step)} aiPatterns={patterns.isEnabled} />;
}
