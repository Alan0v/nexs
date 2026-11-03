import { getTranslations } from 'next-intl/server';
import type { LocaleCode } from '@nexs/config';
import type { CustomRequestData, CustomRequestStatus } from '@nexs/core';
import { StatusSteps } from '@/components/ui/StatusSteps';
import { formatDate } from '@/lib/format';

/** The happy path, in order. Declined and cancelled are not steps: they end the request where it stood. */
const STEPS = ['submitted', 'reviewing', 'quoted', 'accepted', 'in_production', 'shipped', 'delivered'] as const;
type Step = (typeof STEPS)[number];

const isStep = (status: CustomRequestStatus): status is Step => status !== 'declined' && status !== 'cancelled';

/** Where the request got to: its status, or for an ended one the last step it reached. */
function reachedStep({ status, history }: Pick<CustomRequestData, 'status' | 'history'>): Step {
  if (isStep(status)) return status;
  return history.map((h) => h.status).filter(isStep).at(-1) ?? 'submitted';
}

export async function RequestTimeline({ request, locale }: { request: Pick<CustomRequestData, 'status' | 'history'>; locale: LocaleCode }) {
  const t = await getTranslations({ locale, namespace: 'request' });
  const order = await getTranslations({ locale, namespace: 'order' });
  const ended = request.status === 'declined' || request.status === 'cancelled' ? request.status : null;
  const reached = STEPS.indexOf(reachedStep(request));
  const when = new Map(request.history.map((h) => [h.status, h.at]));
  const endedAt = ended ? when.get(ended) : undefined;

  return (
    <div className="grid gap-4">
      {ended && (
        <p data-testid="request-ended" className="rounded-2xl border-[1.5px] border-solid border-rose bg-rose/10 p-4 font-semibold">
          {t(`${ended}On`, { date: endedAt ? formatDate(endedAt, locale) : '' })}
        </p>
      )}
      <StatusSteps
        testId="request-timeline"
        label={t('progress')}
        doneText={order('stepDone')}
        currentText={order('stepCurrent')}
        ended={ended !== null}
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
