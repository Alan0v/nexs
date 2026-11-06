import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { localize, Money, type MoneyData } from '@nexs/core';
import { OrderPayment } from '@/components/features/order/OrderPayment';
import { OrderTimeline } from '@/components/features/order/OrderTimeline';
import { LineSummary } from '@/components/features/shop/LineSummary';
import { LoopVideo } from '@/components/brand/LoopVideo';
import { ButtonLink } from '@/components/ui/Button';
import { routing } from '@/i18n/routing';
import { formatDate } from '@/lib/format';
import { tracking } from '@/lib/server/shop';

type Props = {
  params: Promise<{ locale: string; number: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
};

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'order' });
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

export default async function OrderPage({ params, searchParams }: Props) {
  const { locale, number } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  // A wrong token and an unknown number look the same, so order numbers cannot be probed.
  const order = await tracking.find(number, first((await searchParams).t) ?? '');
  if (!order) notFound();

  const t = await getTranslations('order');
  const summary = await getTranslations('checkout.summary');
  const { data } = order;
  const money = (value: MoneyData) => Money.fromData(value).format(locale);

  return (
    <div className="wrap pt-[clamp(24px,4vw,48px)] pb-[clamp(48px,7vw,96px)]">
      <header className="mb-[clamp(24px,4vw,40px)] flex items-start justify-between gap-6 max-[480px]:flex-col-reverse">
        <div className="grid gap-2">
          <p className="label-mono text-muted">{t('thanks')}</p>
          <h1 className="text-[clamp(2rem,4vw,3.2rem)] leading-none">{t('title')}</h1>
          <p className="mt-1">
            {t('number')}{' '}
            <span className="font-mono text-[1.15rem] font-semibold" data-testid="order-number" dir="ltr">
              {order.number}
            </span>
          </p>
          <p className="text-muted">{t('placedOn', { date: formatDate(data.history[0]!.at, locale) })}</p>
          <p className="max-w-[60ch] text-muted">{t('keepLink')}</p>
        </div>
        <LoopVideo name="order-placed" className="aspect-video w-[min(320px,38vw)] flex-none rounded-[18px] object-cover max-[640px]:w-full" />
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-[clamp(24px,4vw,48px)] max-[900px]:grid-cols-1">
        <div className="grid gap-[clamp(24px,4vw,48px)]">
          <Section id="progress-title" title={t('progress')}>
            <OrderTimeline order={data} locale={locale} />
          </Section>
          <Section id="payment-title" title={t('payment.title')}>
            <OrderPayment order={order} locale={locale} />
          </Section>
        </div>

        <div className="grid gap-[clamp(24px,4vw,48px)]">
          <Section id="items-title" title={t('items')}>
            <ul>
              {data.lines.map((line) => (
                <LineSummary
                  key={`${line.productId}:${line.colorwayId}:${line.size}`}
                  productId={line.productId}
                  colorwayId={line.colorwayId}
                  name={localize(line.name, locale)}
                  size={line.size}
                  quantity={line.quantity}
                  total={Money.fromData(line.unitPrice).multiply(line.quantity).format(locale)}
                />
              ))}
            </ul>
            <dl className="grid gap-2">
              <div className="flex justify-between gap-4">
                <dt>{summary('subtotal')}</dt>
                <dd className="tabular-nums [unicode-bidi:plaintext]">{money(data.subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>{summary('shipping')}</dt>
                <dd className="tabular-nums [unicode-bidi:plaintext]">{money(data.shipping)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-line pt-3 text-[1.15rem] font-bold">
                <dt>{summary('total')}</dt>
                <dd className="tabular-nums [unicode-bidi:plaintext]" data-testid="order-total">
                  {money(data.total)}
                </dd>
              </div>
            </dl>
          </Section>
          <Section id="delivery-title" title={t('delivery.title')}>
            <p>{t('delivery.to', { city: data.customer.address.city })}</p>
          </Section>
        </div>
      </div>

      <div className="mt-[clamp(24px,4vw,40px)]">
        <ButtonLink variant="stitch" href="/shop">
          {t('continue')}
        </ButtonLink>
      </div>
    </div>
  );
}
