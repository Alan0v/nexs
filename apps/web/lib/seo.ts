import type { Metadata } from 'next';
import { brand, DEFAULT_LOCALE, type LocaleCode } from '@nexs/config';
import { routing } from '@/i18n/routing';

const DEFAULT_SITE_URL = 'https://nexs.studio';

const OG_LOCALE_MAP: Record<LocaleCode, string> = {
  en: 'en_US',
  tr: 'tr_TR',
  ar: 'ar_AR',
  ckb: 'ckb_IQ',
  kmr: 'kmr_TR',
};

export function siteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (fromEnv || brand.url || DEFAULT_SITE_URL).replace(/\/+$/, '');
}

export function getMetadataBase(): URL {
  return new URL(siteUrl());
}

export function indexingEnabled(): boolean {
  return process.env.NEXS_INDEXING === 'on';
}

export function absoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${siteUrl()}${normalized}`;
}

export function localePath(locale: LocaleCode, path = ''): string {
  const clean = path.replace(/^\/+|\/+$/g, '');
  return clean ? `/${locale}/${clean}` : `/${locale}`;
}

export function ogLocale(locale: LocaleCode): string {
  return OG_LOCALE_MAP[locale];
}

export function ogAlternateLocales(current: LocaleCode): string[] {
  return routing.locales.filter((code) => code !== current).map((code) => OG_LOCALE_MAP[code]);
}

export function localeAlternates(locale: LocaleCode, path = ''): NonNullable<Metadata['alternates']> {
  const languages = Object.fromEntries(
    routing.locales.map((code) => [code, localePath(code, path)]),
  ) as Record<string, string>;
  languages['x-default'] = localePath(DEFAULT_LOCALE, path);

  return {
    canonical: localePath(locale, path),
    languages,
  };
}

export function defaultSocialImage(alt?: string) {
  return {
    url: '/opengraph-image',
    width: 1200,
    height: 630,
    alt: alt ?? brand.name,
  };
}

type SocialMetaInput = {
  title: string;
  description: string;
  locale: LocaleCode;
  path?: string;
  images?: NonNullable<Metadata['openGraph']>['images'];
};

export function buildPageMetadata({
  title,
  description,
  locale,
  path = '',
  images,
}: SocialMetaInput): Pick<Metadata, 'alternates' | 'openGraph' | 'twitter'> {
  const url = localePath(locale, path);
  const resolvedImages = images ?? [defaultSocialImage(title)];
  const twitterImages = Array.isArray(resolvedImages)
    ? resolvedImages.map((img) => (typeof img === 'string' || img instanceof URL ? img : img.url))
    : typeof resolvedImages === 'string' || resolvedImages instanceof URL
      ? [resolvedImages]
      : [resolvedImages.url];

  return {
    alternates: localeAlternates(locale, path),
    openGraph: {
      title,
      description,
      url,
      siteName: brand.name,
      locale: ogLocale(locale),
      alternateLocale: ogAlternateLocales(locale),
      type: 'website',
      images: resolvedImages,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: twitterImages.length > 0 ? twitterImages : ['/twitter-image'],
    },
  };
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function organizationJsonLd(description?: string) {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'OnlineStore',
    '@id': `${url}/#organization`,
    name: brand.name,
    url,
    logo: `${url}/icon.svg`,
    email: brand.contact.email,
    telephone: brand.contact.whatsapp,
    ...(description ? { description } : {}),
    address: {
      '@type': 'PostalAddress',
      addressLocality: brand.location.split(',')[0]?.trim() || 'Batman',
      addressCountry: 'TR',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer service',
        email: brand.contact.email,
        telephone: brand.contact.whatsapp,
        availableLanguage: ['English', 'Turkish', 'Arabic', 'Kurdish'],
      },
    ],
  };
}

export function websiteJsonLd(locale: LocaleCode, description: string) {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${url}/#website`,
    name: brand.name,
    url: `${url}/${locale}`,
    inLanguage: locale,
    description,
    publisher: { '@id': `${url}/#organization` },
  };
}

export function breadcrumbJsonLd(items: ReadonlyArray<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
