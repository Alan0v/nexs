'use client';

import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { useModalDialog } from './use-modal-dialog';

type Props = Omit<ComponentProps<'dialog'>, 'open' | 'onClose'> & { open: boolean; onClose: () => void };

/** A centred modal on the native <dialog>: focus trap, Escape and inert page come from the browser. */
export function Dialog({ open, onClose, className, ...rest }: Props) {
  const ref = useModalDialog(open, onClose, 250);
  return (
    <dialog
      ref={ref}
      className={cn(
        'm-auto max-h-[calc(100dvh-48px)] w-full max-w-[min(1000px,calc(100vw-32px))] overflow-auto rounded-3xl bg-bg p-0 text-fg',
        'scale-[.98] opacity-0 transition-[opacity,scale] duration-300 ease-expo data-[open]:scale-100 data-[open]:opacity-100',
        'backdrop:bg-coal/0 backdrop:transition-colors backdrop:duration-300 data-[open]:backdrop:bg-coal/50 backdrop:backdrop-blur-[3px]',
        className,
      )}
      {...rest}
    />
  );
}
