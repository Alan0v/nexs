import { inkFor } from '@/lib/shop/color';
import { MOTIFS } from './garment-motifs';
import { SHAPES, type GarmentShape } from './garment-shapes';

type Props = {
  shape: GarmentShape;
  motif: string;
  /** Yarn colour as #rrggbb; the stitch ink is chosen to read on it. */
  color: string;
  className?: string;
};

/**
 * Placeholder product illustration drawn from a shape, a stitch motif and a yarn colour.
 * Replaced by photography once `images` are filled in.
 */
export function GarmentArt({ shape, motif, color, className }: Props) {
  const d = SHAPES[shape];
  const ink = inkFor(color);
  return (
    <svg viewBox="-250 -190 500 380" aria-hidden="true" className={className}>
      <path d={d} fill="var(--color-coal)" opacity=".14" transform="translate(7 12)" />
      <path d={d} fill={color} />
      <path d={d} transform="scale(.9)" fill="none" stroke={ink} strokeWidth={2.6} strokeDasharray="9 7" strokeLinecap="round" opacity=".8" />
      {MOTIFS[motif]?.(ink)}
    </svg>
  );
}
