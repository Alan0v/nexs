import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SavedPieces } from '@/components/features/shop/SavedPieces';
import { routing } from '@/i18n/routing';
import { localeAlternates } from '@/lib/seo';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const seo = await getTranslations({ locale, namespace: 'seo' });
  return {
    title: seo('saved.title'),
    description: seo('saved.description'),
    alternates: localeAlternates(locale, 'saved'),
    robots: { index: false, follow: false },
  };
}

export default async function SavedPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <SavedPieces />;
}
