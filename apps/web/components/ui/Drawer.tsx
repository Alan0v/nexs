'use client';

import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { useModalDialog } from './use-modal-dialog';

type Props = Omit<ComponentProps<'dialog'>, 'open' | 'onClose'> & { open: boolean; onClose: () => void };

/** A sheet that slides in from the inline-end edge (the left edge in right-to-left languages). */
export function Drawer({ open, onClose, className, ...rest }: Props) {
  const ref = useModalDialog(open, onClose, 500);
  return (
    <dialog
      ref={ref}
      className={cn(
        'm-0 ms-auto me-0 h-dvh max-h-none max-w-none bg-bg p-0 text-fg',
        'translate-x-full transition-transform duration-500 ease-expo rtl:-translate-x-full data-[open]:translate-x-0',
        'backdrop:bg-coal/0 backdrop:transition-colors backdrop:duration-500 data-[open]:backdrop:bg-coal/45',
        className,
      )}
      {...rest}
    />
  );
}
