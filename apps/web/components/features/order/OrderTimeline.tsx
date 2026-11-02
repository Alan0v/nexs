import { getTranslations } from 'next-intl/server';
import type { LocaleCode } from '@nexs/config';
import type { OrderData, OrderStatus } from '@nexs/core';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';

/** The happy path, in order. `cancelled` is not a step: it ends the order wherever it stood. */
const STEPS = ['pending', 'confirmed', 'in_production', 'shipped', 'delivered'] as const;
type Step = (typeof STEPS)[number];

const isStep = (status: OrderStatus): status is Step => status !== 'cancelled';

/** Where the order got to: its status, or for a cancelled order the last step it reached. */
function reachedStep({ status, history }: Pick<OrderData, 'status' | 'history'>): Step {
  if (isStep(status)) return status;
  return history.map((h) => h.status).filter(isStep).at(-1) ?? 'pending';
}

export async function OrderTimeline({ order, locale }: { order: Pick<OrderData, 'status' | 'history'>; locale: LocaleCode }) {
  const t = await getTranslations({ locale, namespace: 'order' });
  const cancelled = order.status === 'cancelled';
  const reached = STEPS.indexOf(reachedStep(order));
  const when = new Map(order.history.map((h) => [h.status, h.at]));
  const cancelledAt = when.get('cancelled');

  return (
    <div className="grid gap-4">
      {cancelled && (
        <p data-testid="order-cancelled" className="rounded-2xl border-[1.5px] border-solid border-rose bg-rose/10 p-4 font-semibold">
          {cancelledAt ? t('cancelledOn', { date: formatDate(cancelledAt, locale) }) : t('cancelled')}
        </p>
      )}
      <ol aria-label={t('progress')} className={cn('grid', cancelled && 'opacity-60')} data-testid="order-timeline">
        {STEPS.map((step, index) => {
          const state = index < reached ? 'done' : index === reached ? 'current' : 'todo';
          const at = when.get(step);
          return (
            <li
              key={step}
              data-step={step}
              data-state={state}
              aria-current={state === 'current' && !cancelled ? 'step' : undefined}
              className="grid grid-cols-[22px_minmax(0,1fr)] gap-x-3.5"
            >
              <span className="grid justify-items-center">
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 size-[22px] rounded-full border-[1.5px]',
                    state === 'done' && 'border-coal bg-coal',
                    state === 'current' && 'border-rose bg-rose ring-4 ring-rose/25',
                    state === 'todo' && 'border-dashed border-coal/40 bg-transparent',
                  )}
                />
                {index < STEPS.length - 1 && (
                  <span aria-hidden="true" className="min-h-6 w-0 flex-1 border-s-[1.5px] border-dashed border-coal/35" />
                )}
              </span>
              <div className="pb-5">
                <div className={cn('font-semibold', state === 'todo' && 'text-muted')}>
                  {t(`status.${step}`)}
                  {state === 'done' && <span className="sr-only"> · {t('stepDone')}</span>}
                  {state === 'current' && !cancelled && <span className="sr-only"> · {t('stepCurrent')}</span>}
                </div>
                {at && <div className="text-[.85rem] text-muted tabular-nums">{formatDate(at, locale)}</div>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
