import { cn } from '@/lib/cn';

export type StatusStep = {
  id: string;
  label: string;
  state: 'done' | 'current' | 'todo';
  /** Already formatted for the page's language. */
  date?: string;
};

type Props = {
  steps: readonly StatusStep[];
  /** Accessible name of the list. */
  label: string;
  /** Spoken after a completed and the current step, so the state is not only colour. */
  doneText: string;
  currentText: string;
  /** The process ended early (cancelled, declined): fade the list and drop `aria-current`. */
  ended?: boolean;
  testId?: string;
};

/** A vertical progress list: dots joined by a stitched line, the current step in rose. */
export function StatusSteps({ steps, label, doneText, currentText, ended = false, testId }: Props) {
  return (
    <ol aria-label={label} className={cn('grid', ended && 'opacity-60')} data-testid={testId}>
      {steps.map((step, index) => (
        <li
          key={step.id}
          data-step={step.id}
          data-state={step.state}
          aria-current={step.state === 'current' && !ended ? 'step' : undefined}
          className="grid grid-cols-[22px_minmax(0,1fr)] gap-x-3.5"
        >
          <span className="grid justify-items-center">
            <span
              aria-hidden="true"
              className={cn(
                'mt-0.5 size-[22px] rounded-full border-[1.5px]',
                step.state === 'done' && 'border-coal bg-coal',
                step.state === 'current' && 'border-rose bg-rose ring-4 ring-rose/25',
                step.state === 'todo' && 'border-dashed border-coal/40 bg-transparent',
              )}
            />
            {index < steps.length - 1 && <span aria-hidden="true" className="min-h-6 w-0 flex-1 border-s-[1.5px] border-dashed border-coal/35" />}
          </span>
          <div className="pb-5">
            <div className={cn('font-semibold', step.state === 'todo' && 'text-muted')}>
              {step.label}
              {step.state === 'done' && <span className="sr-only"> · {doneText}</span>}
              {step.state === 'current' && !ended && <span className="sr-only"> · {currentText}</span>}
            </div>
            {step.date && <div className="text-[.85rem] text-muted tabular-nums">{step.date}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
