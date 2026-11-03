import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getLocale } from '@nexs/config';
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
import { catalog, shopperRegion } from '@/lib/server/shop';
import { fontVariables } from '../fonts';
import '../globals.css';

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export const viewport: Viewport = { viewportFit: 'cover' };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'site' });
  return {
    title: t('title'),
    description: t('description'),
    // Sample products and draft text: kept out of search engines until launch sets NEXS_INDEXING=on.
    ...(process.env.NEXS_INDEXING === 'on' ? {} : { robots: { index: false, follow: false } }),
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const { dir } = getLocale(locale);
  const { id: regionId, currency } = await shopperRegion();
  const [t, products, categories, yarns] = await Promise.all([
    getTranslations('common'),
    catalog.listing({ currency }),
    catalog.categories(),
    catalog.yarns(),
  ]);

  return (
    <html lang={locale} dir={dir} className={fontVariables}>
      <body className="overflow-x-clip">
        <NextIntlClientProvider>
          <ShopProvider data={{ regionId, currency, products: products.map((p) => p.data), categories, yarns }}>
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
