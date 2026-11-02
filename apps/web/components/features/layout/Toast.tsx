'use client';

import { useEffect, useState } from 'react';
import { Knot } from '@/components/brand/Knot';
import { useUiStore } from '@/lib/stores/ui-store';
import { cn } from '@/lib/cn';

/** A short message at the bottom of the screen. Announced to screen readers as a status. */
export function Toast() {
  const toast = useUiStore((s) => s.toast);
  const [dismissedId, setDismissedId] = useState(0);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setDismissedId(toast.id), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const on = !!toast && dismissedId !== toast.id;

  return (
    <div
      role="status"
      className={cn(
        'pointer-events-none fixed start-1/2 bottom-[calc(env(safe-area-inset-bottom,0px)+24px)] z-[90] inline-flex -translate-x-1/2 items-center gap-2.5 rounded-full bg-coal px-[18px] py-3 text-[.9rem] font-semibold text-snow rtl:translate-x-1/2',
        'transition-[opacity,translate] duration-[400ms] ease-expo',
        on ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0',
      )}
    >
      <Knot className="size-4 text-rose-2" />
      <span>{toast?.text}</span>
    </div>
  );
}
