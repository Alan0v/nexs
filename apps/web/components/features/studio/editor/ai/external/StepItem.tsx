import type { ReactNode } from 'react';

type Props = { number: number; id: string; title: string; children: ReactNode };

/** One numbered step of the external flow: a labelled group so a screen reader knows which step it is in. */
export function StepItem({ number, id, title, children }: Props) {
  return (
    <li>
      <div role="group" aria-labelledby={id} className="grid gap-3">
        <h3 id={id} className="flex items-center gap-2.5 text-lg">
          <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-full bg-coal text-[.85rem] font-bold text-snow">
            {number}
          </span>
          {title}
        </h3>
        {children}
      </div>
    </li>
  );
}
