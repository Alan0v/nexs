import { getTranslations } from 'next-intl/server';
import type { LocaleCode } from '@nexs/config';
import type { OrderData, OrderStatus } from '@nexs/core';
import { StatusSteps } from '@/components/ui/StatusSteps';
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
      <StatusSteps
        testId="order-timeline"
        label={t('progress')}
        doneText={t('stepDone')}
        currentText={t('stepCurrent')}
        ended={cancelled}
        steps={STEPS.map((step, index) => {
          const at = when.get(step);
          return {
            id: step,
            label: t(`status.${step}`),
            state: index < reached ? 'done' : index === reached ? 'current' : 'todo',
            date: at ? formatDate(at, locale) : undefined,
          };
        })}
      />
    </div>
  );
}
