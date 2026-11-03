import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ContactMethods, DeliveryRates, SizeTable } from '@/components/features/info/InfoExtras';
import { FaqList, InfoSections } from '@/components/features/info/InfoSections';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { INFO_SLUGS, isInfoSlug, loadInfoPage, type InfoSlug } from '@/lib/info-pages';

type Props = { params: Promise<{ locale: string; slug: string[] }> };

/** One known page name, or null: deeper paths and unknown names are this locale's 404. */
const pageSlug = (slug: string[]): InfoSlug | null => (slug.length === 1 && isInfoSlug(slug[0]!) ? slug[0]! : null);

const FOOTER_LABEL = {
  about: 'about',
  'size-guide': 'sizing',
  care: 'care',
  delivery: 'shipping',
  faq: 'faq',
  contact: 'contact',
  privacy: 'privacy',
  terms: 'terms',
} as const satisfies Record<InfoSlug, string>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const name = pageSlug(slug);
  if (!hasLocale(routing.locales, locale) || !name) return {};
  const page = await loadInfoPage(locale, name);
  return { title: page.title, description: page.description };
}

// The help and legal pages, and this locale's 404 for any other address below /[locale].
export default async function InfoPageRoute({ params }: Props) {
  const { locale, slug } = await params;
  const name = pageSlug(slug);
  if (!hasLocale(routing.locales, locale) || !name) notFound();
  setRequestLocale(locale);

  const [page, t, footer] = await Promise.all([loadInfoPage(locale, name), getTranslations('info'), getTranslations('footer')]);

  return (
    <div className="wrap grid gap-[clamp(32px,5vw,56px)] pt-[clamp(24px,4vw,48px)] pb-[clamp(48px,7vw,96px)]" data-testid="info-page" data-page={name}>
      <header className="grid max-w-[68ch] gap-4">
        <h1 className="text-[clamp(2.2rem,5vw,3.8rem)] leading-none">{page.title}</h1>
        <p className="text-[clamp(1.05rem,1.6vw,1.25rem)] leading-relaxed text-muted">{page.lead}</p>
        {page.draft && (
          <p role="note" className="w-fit rounded-full bg-gold/25 px-4 py-1.5 text-[.85rem] font-medium" data-testid="info-draft">
            {t('draft')}
          </p>
        )}
      </header>

      {name === 'size-guide' && <SizeTable />}
      {name === 'delivery' && <DeliveryRates />}
      {name === 'faq' ? <FaqList sections={page.sections} /> : <InfoSections sections={page.sections} />}
      {name === 'contact' && <ContactMethods />}

      <nav aria-labelledby="more-help" className="grid gap-3 border-t-[1.5px] border-dashed border-coal/35 pt-6">
        <h2 id="more-help" className="label-mono text-muted">
          {t('more')}
        </h2>
        <ul className="flex flex-wrap gap-2">
          {INFO_SLUGS.filter((other) => other !== name).map((other) => (
            <li key={other}>
              <Link href={`/${other}`} className="inline-block rounded-full border-[1.5px] border-dashed border-coal/35 px-4 py-1.5 text-[.9rem] no-underline hover:border-solid hover:border-coal">
                {footer(FOOTER_LABEL[other])}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
