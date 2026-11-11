import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { currencies, getLocale } from '@nexs/config';
import { AnnouncementBar } from '@/components/features/layout/AnnouncementBar';
import { Footer } from '@/components/features/layout/Footer';
import { Header } from '@/components/features/layout/Header';
import { MobileMenu } from '@/components/features/layout/MobileMenu';
import { SearchDialog } from '@/components/features/layout/SearchDialog';
import { Toast } from '@/components/features/layout/Toast';
import { CartDrawer } from '@/components/features/cart/CartDrawer';
import { INTRO_SCRIPT, IntroLoader } from '@/components/features/home/IntroLoader';
import { QuickView } from '@/components/features/shop/QuickView';
import { ShopProvider } from '@/components/features/shop/ShopProvider';
import { routing } from '@/i18n/routing';
import {
  defaultSocialImage,
  getMetadataBase,
  indexingEnabled,
  ogAlternateLocales,
  ogLocale,
} from '@/lib/seo';
import { catalog, shopperRegion } from '@/lib/server/shop';
import { fontVariables } from '../fonts';
import '../globals.css';

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export const viewport: Viewport = { viewportFit: 'cover', themeColor: '#1c1c1c' };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const [site, seo] = await Promise.all([
    getTranslations({ locale, namespace: 'site' }),
    getTranslations({ locale, namespace: 'seo' }),
  ]);
  const brandTitle = site('title');
  const defaultTitle = `${brandTitle} — ${seo('home.title')}`;
  const description = site('description');
  return {
    metadataBase: getMetadataBase(),
    title: {
      default: defaultTitle,
      template: `%s · ${brandTitle}`,
    },
    description,
    openGraph: {
      type: 'website',
      siteName: brandTitle,
      title: defaultTitle,
      description,
      locale: ogLocale(locale),
      alternateLocale: ogAlternateLocales(locale),
      images: [defaultSocialImage(defaultTitle)],
    },
    twitter: {
      card: 'summary_large_image',
      title: defaultTitle,
      description,
      images: ['/twitter-image'],
    },
    // Sample products and draft text: kept out of search engines until launch sets NEXS_INDEXING=on.
    ...(indexingEnabled() ? {} : { robots: { index: false, follow: false } }),
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const { dir } = getLocale(locale);
  const { id: regionId, currency } = await shopperRegion();
  const [t, products, categories, yarns, ...allByCurrency] = await Promise.all([
    getTranslations('common'),
    catalog.listing({ currency }),
    catalog.categories(),
    catalog.yarns(),
    ...currencies.map(({ code }) => catalog.listing({ currency: code })),
  ]);
  const allProducts = [...new Map(allByCurrency.flat().map((p) => [p.id, p])).values()];

  return (
    <html lang={locale} dir={dir} className={fontVariables}>
      <body className="overflow-x-clip">
        <NextIntlClientProvider>
          <ShopProvider
            data={{
              regionId,
              currency,
              products: products.map((p) => p.data),
              allProducts: allProducts.map((p) => p.data),
              categories,
              yarns,
            }}
          >
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[110] focus:rounded-full focus:bg-coal focus:px-5 focus:py-3 focus:text-snow"
            >
              {t('skip')}
            </a>
            <IntroLoader />
            {/* Before the page paints, so a first visit never flashes the site ahead of the curtain. */}
            <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
            <AnnouncementBar />
            <Header />
            <main id="main">{children}</main>
            <Footer />
            <CartDrawer />
            <QuickView />
            <SearchDialog />
            <MobileMenu />
            <Toast />
          </ShopProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
