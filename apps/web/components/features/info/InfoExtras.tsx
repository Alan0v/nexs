import { getLocale, getTranslations } from 'next-intl/server';
import {
  brand,
  getPaymentMethodsForRegion,
  regions,
  type LocaleCode,
  type PaymentMethodId,
} from '@nexs/config';
import { Money } from '@nexs/core';
import { SIZE_PRESETS } from '@nexs/stitch';
import { formatCount } from '@/lib/format';

const table =
  'w-full min-w-[420px] border-collapse text-start [&_td]:border-b [&_td]:border-line [&_td]:py-3 [&_td]:pe-4 [&_tbody_th]:border-b [&_tbody_th]:border-line [&_thead_th]:border-b-[1.5px] [&_thead_th]:border-coal [&_th]:py-3 [&_th]:pe-4 [&_th]:text-start [&_th]:font-semibold';
const caption = 'label-mono mb-3 text-start text-muted';

const MEASURES = ['chest', 'length', 'sleeve', 'head'] as const;

/** The studio's standard sizes, so the guide and the made-to-measure presets never disagree. */
export async function SizeTable() {
  const locale = (await getLocale()) as LocaleCode;
  const [t, measure] = await Promise.all([
    getTranslations('info.sizes'),
    getTranslations('measure'),
  ]);
  return (
    <div className="overflow-x-auto" data-testid="size-table">
      <table className={table}>
        <caption className={caption}>{t('caption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('size')}</th>
            {MEASURES.map((key) => (
              <th key={key} scope="col">
                {measure(`fields.${key}.label`)}{' '}
                <span className="font-normal text-muted">({measure('unit')})</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(SIZE_PRESETS).map(([size, values]) => (
            <tr key={size}>
              <th scope="row">{size}</th>
              {MEASURES.map((key) => (
                <td key={key} className="font-mono">
                  {formatCount(values[key], locale)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const PAY_LABEL: Record<PaymentMethodId, 'payCod' | 'payCard' | 'payWhatsapp'> = {
  cash_on_delivery: 'payCod',
  card: 'payCard',
  whatsapp: 'payWhatsapp',
};

/** Rates and payment methods straight from config, so the page shows what checkout charges. */
export async function DeliveryRates() {
  const locale = (await getLocale()) as LocaleCode;
  const [t, regionName, footer] = await Promise.all([
    getTranslations('info.rates'),
    getTranslations('regions'),
    getTranslations('footer'),
  ]);
  return (
    <div className="overflow-x-auto" data-testid="delivery-rates">
      <table className={table}>
        <caption className={caption}>{t('caption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('region')}</th>
            <th scope="col">{t('price')}</th>
            <th scope="col">{t('pay')}</th>
          </tr>
        </thead>
        <tbody>
          {regions.map((region) => (
            <tr key={region.id}>
              <th scope="row">{regionName(region.id)}</th>
              <td className="font-mono">
                {Money.fromMajor(region.flatRate, region.currency).format(locale)}
              </td>
              <td>
                {getPaymentMethodsForRegion(region.id)
                  .map((m) => footer(PAY_LABEL[m.id]))
                  .join(' · ')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export async function ContactMethods() {
  const t = await getTranslations('info.contact');
  const phone = brand.contact.whatsapp;
  const methods = [
    {
      label: t('whatsapp'),
      value: phone,
      href: `https://wa.me/${phone.replace(/\D/g, '')}`,
      external: true,
    },
    {
      label: t('email'),
      value: brand.contact.email,
      href: `mailto:${brand.contact.email}`,
      external: false,
    },
    { label: t('location'), value: t('place'), href: null, external: false },
  ];
  return (
    <section aria-labelledby="contact-methods" className="grid gap-4">
      <h2 id="contact-methods" className="text-[clamp(1.4rem,2.4vw,1.8rem)] leading-tight">
        {t('heading')}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-3" data-testid="contact-methods">
        {methods.map((m) => {
          const card =
            'grid h-full gap-1 rounded-3xl border-[1.5px] border-dashed border-coal/35 p-5 no-underline';
          return (
            <li key={m.label}>
              {m.href ? (
                <a
                  href={m.href}
                  {...(m.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className={`${card} transition-colors hover:border-solid hover:border-coal`}
                >
                  <span className="label-mono text-muted">{m.label}</span>
                  {/* Numbers and addresses read left to right in every language. */}
                  <bdi dir="ltr" className="font-semibold break-all">
                    {m.value}
                  </bdi>
                </a>
              ) : (
                <div className={card}>
                  <span className="label-mono text-muted">{m.label}</span>
                  <span className="font-semibold">{m.value}</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
