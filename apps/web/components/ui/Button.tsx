import type { ComponentProps } from 'react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'stitch' | 'light';

const base =
  'inline-flex items-center justify-center gap-2.5 rounded-full border-[1.5px] px-6 py-[15px] text-[.95rem] font-semibold no-underline transition-colors duration-200';

const variants: Record<Variant, string> = {
  primary: 'border-transparent bg-coal text-snow hover:bg-accent hover:text-on-accent',
  stitch: 'border-dashed border-coal bg-transparent hover:border-solid hover:bg-coal hover:text-snow',
  light: 'border-transparent bg-snow text-coal hover:bg-gold',
};

export function buttonClass({ variant = 'primary', wide }: { variant?: Variant; wide?: boolean } = {}) {
  return cn(base, variants[variant], wide && 'w-full');
}

type Options = { variant?: Variant; wide?: boolean };

export function Button({ variant, wide, className, type = 'button', ...rest }: ComponentProps<'button'> & Options) {
  return <button type={type} className={cn(buttonClass({ variant, wide }), className)} {...rest} />;
}

export function ButtonLink({ variant, wide, className, ...rest }: ComponentProps<typeof Link> & Options) {
  return <Link className={cn(buttonClass({ variant, wide }), className)} {...rest} />;
}
