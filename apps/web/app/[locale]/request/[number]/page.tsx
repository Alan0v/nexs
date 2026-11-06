import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getRegion } from '@nexs/config';
import { localize, Money } from '@nexs/core';
import { analyze, StitchDesign } from '@nexs/stitch';
import { RequestTimeline } from '@/components/features/request/RequestTimeline';
import { MeasurementList } from '@/components/features/studio/review/MeasurementList';
import { PanelPreviews } from '@/components/features/studio/review/PanelPreviews';
import { YarnList } from '@/components/features/studio/review/YarnList';
import { LoopVideo } from '@/components/brand/LoopVideo';
import { ButtonLink } from '@/components/ui/Button';
import { routing } from '@/i18n/routing';
import { formatCount, formatDate } from '@/lib/format';
import { catalog, customRequests } from '@/lib/server/shop';
import { shownMeasurements } from '@/lib/studio/measurements';
import { coloursOf, panelImageSrc } from '@/lib/studio/panel-image';

type Props = {
  params: Promise<{ locale: string; number: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
};

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'request' });
  // The tracking token is in this page's address, so keep it out of the Referer header too.
  return { title: t('title'), robots: { index: false, follow: false }, referrer: 'no-referrer' };
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid content-start gap-4 rounded-3xl border-[1.5px] border-dashed border-coal/35 p-5">
      <h2 id={id} className="text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default async function RequestPage({ params, searchParams }: Props) {
  const { locale, number } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const token = first((await searchParams).t) ?? '';
  // A wrong token and an unknown number look the same, so request numbers cannot be probed.
  const request = await customRequests.track(number, token);
  if (!request) notFound();

  const { data } = request;
  const [t, measure, analysisText, templates, panelNames, yarns, pieces] = await Promise.all([
    getTranslations('request'),
    getTranslations('measure'),
    getTranslations('editor.analysis'),
    getTranslations('templates'),
    getTranslations('panels'),
    catalog.yarns(),
    catalog.listing({ currency: getRegion(data.regionId).currency }),
  ]);

  const design = StitchDesign.fromData(data.design);
  const colours = coloursOf(yarns);
  const { stats } = analyze(design);
  const base = data.baseProductId ? pieces.find((p) => p.id === data.baseProductId) : undefined;
  const name = base ? localize(base.data.name, locale) : templates(`${design.templateId}.name`);

  const panels = design.panels.map((panel) => ({
    id: panel.id,
    label: panelNames(panel.id),
    src: panelImageSrc(design, panel.id, colours),
  }));
  const yarnRows = design.palette
    .filter((id) => stats.byYarn[id])
    .map((id) => {
      const yarn = yarns.find((y) => y.id === id);
      const grams = stats.grams[id];
      return {
        id,
        name: yarn ? localize(yarn.name, locale) : id,
        hex: colours[id] ?? '#9ca3af',
        detail: grams ? analysisText('grams', { grams: formatCount(grams, locale) }) : undefined,
      };
    });
  const measurementRows = shownMeasurements(design.templateId, design.measurements).map(({ key, value }) => ({
    key,
    label: measure(`fields.${key}.label`),
    value: `${formatCount(value, locale)} ${measure('unit')}`,
  }));

  return (
    <div className="wrap pt-[clamp(24px,4vw,48px)] pb-[clamp(48px,7vw,96px)]">
      <header className="mb-[clamp(24px,4vw,40px)] flex items-start justify-between gap-6 max-[480px]:flex-col-reverse">
        <div className="grid gap-2">
          <p className="label-mono text-muted">{t('thanks')}</p>
          <h1 className="text-[clamp(2rem,4vw,3.2rem)] leading-none">{t('title')}</h1>
          <p className="mt-1">
            {t('number')}{' '}
            <span className="font-mono text-[1.15rem] font-semibold" data-testid="request-number" dir="ltr">
              {request.number}
            </span>
          </p>
          <p className="text-muted">{t('sentOn', { date: formatDate(data.history[0]!.at, locale) })}</p>
          <p className="max-w-[60ch] text-muted">{t('keepLink')}</p>
        </div>
        <LoopVideo name="order-placed" className="aspect-video w-[min(320px,38vw)] flex-none rounded-[18px] object-cover max-[640px]:w-full" />
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-[clamp(24px,4vw,48px)] max-[900px]:grid-cols-1">
        <div className="grid gap-[clamp(24px,4vw,48px)]">
          <Section id="progress-title" title={t('progress')}>
            <RequestTimeline request={data} locale={locale} />
          </Section>
          <Section id="quote-title" title={t('quote.title')}>
            {data.quote ? (
              <div className="grid gap-3" data-testid="request-quote">
                <p className="flex justify-between gap-4 text-[1.15rem] font-bold">
                  <span>{t('quote.price')}</span>
                  <span className="tabular-nums [unicode-bidi:plaintext]">{Money.fromData(data.quote.price).format(locale)}</span>
                </p>
                {data.quote.note && (
                  <div>
                    <p className="text-[.85rem] font-semibold text-muted">{t('quote.note')}</p>
                    <p>{data.quote.note}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-muted">{t('quote.pending')}</p>
            )}
          </Section>
          <Section id="next-title" title={t('next.title')}>
            <ol className="grid list-decimal gap-2 ps-5 marker:font-semibold">
              <li>{t('next.one')}</li>
              <li>{t('next.two')}</li>
              <li>{t('next.three')}</li>
            </ol>
          </Section>
        </div>

        <div className="grid gap-[clamp(24px,4vw,48px)]">
          <Section id="design-title" title={t('design')}>
            <p className="text-muted">{base ? t('basedOn', { name }) : name}</p>
            <PanelPreviews panels={panels} />
          </Section>
          <Section id="yarns-title" title={t('yarns')}>
            <YarnList rows={yarnRows} />
          </Section>
          {measurementRows.length > 0 && (
            <Section id="measurements-title" title={t('measurements')}>
              <MeasurementList rows={measurementRows} />
            </Section>
          )}
          {data.notes && (
            <Section id="notes-title" title={t('notes')}>
              <p className="whitespace-pre-line">{data.notes}</p>
            </Section>
          )}
          {data.references.length > 0 && (
            <Section id="photos-title" title={t('photos')}>
              <ul className="flex flex-wrap gap-3" data-testid="request-photos">
                {data.references.map((reference, index) => (
                  <li key={reference.key}>
                    {/* Served by the route handler, which checks the token again for every photo. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/v1/requests/${encodeURIComponent(request.number)}/references/${encodeURIComponent(reference.key.slice('references/'.length))}?t=${encodeURIComponent(token)}`}
                      alt={t('photoAlt', { number: formatCount(index + 1, locale) })}
                      width={120}
                      height={120}
                      className="size-[120px] rounded-2xl object-cover"
                    />
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </div>

      <div className="mt-[clamp(24px,4vw,40px)]">
        <ButtonLink variant="stitch" href="/studio">
          {t('another')}
        </ButtonLink>
      </div>
    </div>
  );
}
