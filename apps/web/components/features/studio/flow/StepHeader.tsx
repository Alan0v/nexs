'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { useStudioStore } from '@/lib/stores/studio-store';
import { furthestStep, stepsFor } from '@/lib/studio/steps';

/** The progress header: every step of this garment's flow, with the finished ones as links back. */
export function StepHeader() {
  const t = useTranslations('studioFlow');
  const step = useStudioStore((s) => s.step);
  const templateId = useStudioStore((s) => s.templateId);
  const hasDesign = useStudioStore((s) => s.design !== null);
  const setStep = useStudioStore((s) => s.setStep);

  const steps = stepsFor(templateId);
  const current = steps.indexOf(step);
  const limit = steps.indexOf(furthestStep({ templateId, hasDesign }));

  return (
    <nav aria-label={t('progress')} className="mb-[clamp(20px,3vw,36px)]">
      <ol className="flex items-center gap-1.5" data-testid="step-header">
        {steps.map((id, index) => {
          const state = index < current ? 'done' : index === current ? 'current' : 'todo';
          const reachable = index <= limit && index !== current;
          const label = (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-7 flex-none place-items-center rounded-full border-[1.5px] text-[.8rem] font-bold tabular-nums',
                  state === 'done' && 'border-coal bg-coal text-snow',
                  state === 'current' && 'border-rose bg-rose text-on-accent ring-4 ring-rose/25',
                  state === 'todo' && 'border-dashed border-coal/40 text-muted',
                )}
              >
                {index + 1}
              </span>
              <span className={cn('text-[.9rem] font-semibold', state !== 'current' && 'max-[720px]:sr-only', state === 'todo' && 'text-muted')}>
                {t(`steps.${id}`)}
              </span>
            </>
          );
          return (
            <li key={id} data-step={id} data-state={state} aria-current={state === 'current' ? 'step' : undefined} className="flex items-center gap-1.5 min-[721px]:flex-1 last:flex-none">
              {reachable ? (
                <button type="button" onClick={() => setStep(id)} className="inline-flex items-center gap-2 rounded-full border-0 bg-transparent p-1 hover:bg-sunk">
                  {label}
                </button>
              ) : (
                <span className="inline-flex items-center gap-2 p-1">{label}</span>
              )}
              {index < steps.length - 1 && <span aria-hidden="true" className="h-0 min-w-3 flex-1 border-t-[1.5px] border-dashed border-coal/35 max-[720px]:hidden" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
