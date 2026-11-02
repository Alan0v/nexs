import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Stitched border that goes solid on hover and focus, like the buttons. */
export const controlClass = cn(
  'w-full rounded-xl border-[1.5px] border-dashed border-coal/35 bg-transparent px-4 py-3 text-[1rem]',
  'placeholder:text-muted/70 hover:border-solid hover:border-coal/60 focus:border-solid focus:border-coal',
  'aria-[invalid=true]:border-solid aria-[invalid=true]:border-rose',
  'disabled:opacity-60',
);

type ControlProps = { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string };

type Props = {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  /** Renders the control with the id and ARIA wiring it needs to be labelled and described. */
  children: (control: ControlProps) => ReactNode;
};

/**
 * A labelled form control with an optional hint and error. The label, hint and error are all tied
 * to the control, so a screen reader reads them when the control is focused.
 */
export function Field({ id, label, hint, error, children }: Props) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-[.9rem] font-semibold">
        {label}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {hint && (
        <p id={hintId} className="text-[.85rem] text-muted">
          {hint}
        </p>
      )}
      {error && (
        // Rose text on snow fails contrast below 24px, so the error is coal text with a rose marker.
        <p id={errorId} className="flex items-start gap-2 text-[.9rem] font-medium">
          <span aria-hidden="true" className="mt-[.45em] size-2 flex-none rounded-full bg-rose" />
          {error}
        </p>
      )}
    </div>
  );
}
