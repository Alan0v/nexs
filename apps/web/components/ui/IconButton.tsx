import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

type Props = ComponentProps<'button'> & { label: string };

/** A round icon-only button. `label` is its accessible name. */
export function IconButton({ label, className, type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn('inline-grid size-[42px] flex-none place-items-center rounded-full bg-transparent hover:bg-sunk', className)}
      {...rest}
    />
  );
}
