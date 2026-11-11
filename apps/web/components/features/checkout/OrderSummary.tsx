'use client';

import { useTranslations } from 'next-intl';
import { localize, Money } from '@nexs/core';
import { LineSummary } from '@/components/features/shop/LineSummary';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { useShopText } from '@/lib/shop/use-shop-text';
import { UnavailableNotice } from './UnavailableNotice';
import type { QuoteState } from './use-quote';

function Row({ label, value, strong, testId }: { label: string; value: string; strong?: boolean; testId?: string }) {
  return (
    <div className={cn('flex justify-between gap-4', strong && 'border-t border-line pt-3 text-[1.15rem] font-bold')}>
      <dt>{label}</dt>
      <dd className="tabular-nums [unicode-bidi:plaintext]" data-testid={testId}>
        {value}
      </dd>
    </div>
  );
}

/** What the shopper is about to buy, priced by the server for their region. Sticks beside the form on wide screens. */
export function OrderSummary({ state }: { state: QuoteState }) {
  const t = useTranslations('checkout.summary');
  const { locale } = useShopText();
  const { quote, status, retry } = state;
  const money = (data: NonNullable<typeof quote>['total']) => Money.fromData(data).format(locale);

  return (
    <aside
      aria-labelledby="summary-title"
      aria-busy={status === 'loading'}
      className="grid content-start gap-4 rounded-3xl border-[1.5px] border-dashed border-coal/35 p-5 min-[901px]:sticky min-[901px]:top-[88px] min-[901px]:self-start max-[900px]:order-first"
    >
      <h2 id="summary-title" className="text-2xl">
        {t('title')}
      </h2>

      {status === 'error' && (
        <div role="alert" className="grid justify-items-start gap-2.5">
          <p>{t('error')}</p>
          <Button variant="stitch" onClick={retry}>
            {t('retry')}
          </Button>
        </div>
      )}

      {!quote && status !== 'error' && <p className="text-muted">{t('loading')}</p>}

      {quote && status !== 'error' && (
        <div className={cn('grid gap-4 transition-opacity', status === 'loading' && 'opacity-50')}>
          {quote.unavailable.length > 0 && <UnavailableNotice items={quote.unavailable} />}
          {quote.lines.length > 0 && (
            <>
              <ul data-testid="summary-lines">
                {quote.lines.map((line) => (
                  <LineSummary
                    key={`${line.productId}:${line.colorwayId}:${line.size}`}
                    productId={line.productId}
                    colorwayId={line.colorwayId}
                    name={localize(line.name, locale)}
                    size={line.size}
                    quantity={line.quantity}
                    total={money(line.lineTotal)}
                  />
                ))}
              </ul>
              <dl className="grid gap-2">
                <Row label={t('subtotal')} value={money(quote.subtotal)} />
                <Row label={t('shipping')} value={money(quote.shipping)} />
                <Row label={t('total')} value={money(quote.total)} strong testId="summary-total" />
              </dl>
            </>
          )}
        </div>
      )}
    </aside>
  );
}
