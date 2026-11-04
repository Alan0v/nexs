import { cn } from '@/lib/cn';
import { SPOTS, type SpotName } from './spot-art';

export type { SpotName };

type Props = {
  name: SpotName;
  className?: string;
  /** Keep moving instead of waiting for hover. For the one spot that is the focus of its section. */
  live?: boolean;
};

/**
 * A paper-stitch icon, drawn inline so it stays crisp and each part can move. Colours come from the
 * `PaperCard` around it (see the `--pa` tokens). Decorative: the words beside it carry the meaning.
 */
export function Spot({ name, className, live }: Props) {
  return (
    <svg viewBox="0 0 240 240" aria-hidden="true" data-live={live ? '' : undefined} className={cn('pi h-auto select-none', className)}>
      {SPOTS[name]}
    </svg>
  );
}
