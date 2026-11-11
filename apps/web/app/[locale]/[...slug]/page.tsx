import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LoopVideo, type LoopName } from '@/components/brand/LoopVideo';
import { PaperCard, type PaperTone } from '@/components/brand/PaperCard';
import { Spot, type SpotName } from '@/components/brand/Spot';
import { ContactMethods, DeliveryRates, SizeTable } from '@/components/features/info/InfoExtras';
import { FaqList, InfoSections } from '@/components/features/info/InfoSections';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { INFO_SLUGS, isInfoSlug, loadInfoPage, type InfoSlug } from '@/lib/info-pages';
import {
  absoluteUrl,
  breadcrumbJsonLd,
  buildPageMetadata,
  localePath,
  serializeJsonLd,
  siteUrl,
} from '@/lib/seo';

type Props = { params: Promise<{ locale: string; slug: string[] }> };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => INFO_SLUGS.map((slug) => ({ locale, slug: [slug] })));
}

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

/** Pages that open with a photo instead of an icon. */
const PHOTO: Partial<Record<InfoSlug, string>> = { care: '/photos/brand/yarn.webp' };
/** Pages that open with a paper video, and the photo that closes them. */
const VIDEO: Partial<Record<InfoSlug, LoopName>> = { about: 'story-loop', delivery: 'delivery-loop' };
const CLOSING_PHOTO: Partial<Record<InfoSlug, string>> = { about: '/photos/brand/hands.webp', delivery: '/photos/brand/parcel.webp' };

const PICTURE = {
  about: ['page-about', 'midnight'],
  'size-guide': ['page-size', 'midnight'],
  care: ['page-care', 'gold'],
  delivery: ['usp-delivery', 'gold'],
  faq: ['page-faq', 'coal'],
  contact: ['page-contact', 'rose'],
  privacy: ['page-legal', 'rose'],
  terms: ['page-legal', 'rose'],
} as const satisfies Record<InfoSlug, readonly [SpotName, PaperTone]>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const name = pageSlug(slug);
  if (!hasLocale(routing.locales, locale) || !name) return {};
  const [page, site] = await Promise.all([
    loadInfoPage(locale, name),
    getTranslations({ locale, namespace: 'site' }),
  ]);
  const editorialPhoto = PHOTO[name] ?? CLOSING_PHOTO[name];
  const editorialAlt = PHOTO[name]
    ? page.imageAlt ?? page.title
    : page.closingImageAlt ?? page.title;

  return {
    title: page.title,
    description: page.description,
    ...buildPageMetadata({
      title: `${page.title} · ${site('title')}`,
      description: page.description,
      locale,
      path: name,
      images: editorialPhoto ? [{ url: editorialPhoto, alt: editorialAlt }] : undefined,
    }),
  };
}

// The help and legal pages, and this locale's 404 for any other address below /[locale].
export default async function InfoPageRoute({ params }: Props) {
  const { locale, slug } = await params;
  const name = pageSlug(slug);
  if (!hasLocale(routing.locales, locale) || !name) notFound();
  setRequestLocale(locale);

  const [page, t, footer, site] = await Promise.all([
    loadInfoPage(locale, name),
    getTranslations('info'),
    getTranslations('footer'),
    getTranslations('site'),
  ]);
  const pageUrl = absoluteUrl(localePath(locale, name));
  const structuredData: Record<string, unknown>[] = [
    breadcrumbJsonLd([
      { name: site('title'), path: localePath(locale) },
      { name: page.title, path: localePath(locale, name) },
    ]),
  ];
  if (name === 'faq') {
    structuredData.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: page.sections.map((section) => ({
        '@type': 'Question',
        name: section.heading,
        acceptedAnswer: {
          '@type': 'Answer',
          text: [...(section.paragraphs ?? []), ...(section.items ?? [])].join(' '),
        },
      })),
    });
  } else if (name === 'about') {
    structuredData.push({
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: page.title,
      description: page.description,
      url: pageUrl,
      inLanguage: locale,
      about: { '@id': `${siteUrl()}/#organization` },
    });
  } else if (name === 'contact') {
    structuredData.push({
      '@context': 'https://schema.org',
      '@type': 'ContactPage',
      name: page.title,
      description: page.description,
      url: pageUrl,
      inLanguage: locale,
      mainEntity: { '@id': `${siteUrl()}/#organization` },
    });
  }

  return (
    <div className="wrap grid gap-[clamp(32px,5vw,56px)] pt-[clamp(24px,4vw,48px)] pb-[clamp(48px,7vw,96px)]" data-testid="info-page" data-page={name}>
      <header className="grid grid-cols-[minmax(0,1fr)_minmax(0,480px)] items-center justify-between gap-[clamp(24px,5vw,56px)] max-[760px]:grid-cols-1">
        <div className="grid gap-4 max-[760px]:order-2">
          <h1 className="text-[clamp(2.2rem,5vw,3.8rem)] leading-none">{page.title}</h1>
          <p className="text-[clamp(1.05rem,1.6vw,1.25rem)] leading-relaxed text-muted">{page.lead}</p>
        </div>
        {VIDEO[name] ? (
          <LoopVideo name={VIDEO[name]} className="aspect-video w-full rounded-[20px] object-cover max-[760px]:order-1" />
        ) : PHOTO[name] ? (
          <span className="relative block aspect-[4/3] w-full max-w-[420px] overflow-hidden rounded-[20px] max-[760px]:order-1 max-[760px]:max-w-none">
            <Image src={PHOTO[name]} alt={page.imageAlt ?? page.title} fill unoptimized priority sizes="(max-width: 760px) 100vw, 420px" className="object-cover" />
          </span>
        ) : (
          <PaperCard tone={PICTURE[name][1]} className="aspect-[4/3] w-full max-w-[380px] max-[760px]:order-1 max-[760px]:max-w-[240px]">
            <Spot name={PICTURE[name][0]} live className="w-[58%]" />
          </PaperCard>
        )}
      </header>

      {name === 'size-guide' && <SizeTable />}
      {name === 'delivery' && <DeliveryRates />}
      {name === 'faq' ? <FaqList sections={page.sections} /> : <InfoSections sections={page.sections} />}
      {name === 'contact' && <ContactMethods />}
      {CLOSING_PHOTO[name] ? (
        <span className="relative block aspect-[16/9] w-full max-w-[760px] overflow-hidden rounded-[20px]">
          <Image src={CLOSING_PHOTO[name]} alt={page.closingImageAlt ?? page.title} fill unoptimized sizes="(max-width: 760px) 100vw, 760px" className="object-cover" />
        </span>
      ) : null}

      <nav aria-labelledby="more-help" className="grid gap-3 border-t-[1.5px] border-dashed border-coal/35 pt-6">
        <h2 id="more-help" className="label-mono text-muted">
          {t('more')}
        </h2>
        <ul className="flex flex-wrap gap-2">
          {INFO_SLUGS.filter((other) => other !== name).map((other) => (
            <li key={other}>
              <Link href={`/${other}`} className="inline-block rounded-full border-[1.5px] border-dashed border-coal/35 px-4 py-2.5 text-[.9rem] no-underline hover:border-solid hover:border-coal">
                {footer(FOOTER_LABEL[other])}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
    </div>
  );
}
