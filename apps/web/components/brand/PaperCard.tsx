import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export type PaperTone = 'rose' | 'rose-light' | 'gold' | 'coal' | 'midnight' | 'snow';

export const TONES: Record<PaperTone, string> = {
  rose: 'bg-rose text-coal',
  'rose-light': 'bg-rose-2 text-coal',
  gold: 'bg-gold text-coal',
  coal: 'bg-coal text-snow',
  midnight: 'bg-midnight text-snow',
  snow: 'bg-bg text-coal shadow-[inset_0_0_0_1px_var(--color-line)]',
};

/** The class list alone, for elements that cannot be a `span`. */
export const paperCardClass = (tone: PaperTone) =>
  cn(
    'relative grid place-items-center overflow-hidden rounded-[20px]',
    'after:pointer-events-none after:absolute after:inset-2.5 after:rounded-[13px] after:border-[1.5px] after:border-dashed after:border-current/55',
    TONES[tone],
  );

/** The base of the paper-stitch system: a coloured card with a stitched line just inside its edge. */
export function PaperCard({ tone, className, ...rest }: ComponentProps<'span'> & { tone: PaperTone }) {
  return <span data-paper={tone} className={cn(paperCardClass(tone), className)} {...rest} />;
}
