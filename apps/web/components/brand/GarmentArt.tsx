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
 * A garment icon drawn from a shape, a stitch motif and a yarn colour. It sways and its stitches
 * run on hover, like the spot icons. Shop cards also fall back to it until a piece has a photo.
 */
export function GarmentArt({ shape, motif, color, className }: Props) {
  const d = SHAPES[shape];
  const ink = inkFor(color);
  return (
    <svg viewBox="-250 -190 500 380" aria-hidden="true" className={`pi ${className ?? ''}`}>
      <g className="pm-sway" style={{ transformOrigin: '0 -150px' }}>
        <path d={d} fill="var(--color-coal)" opacity=".14" transform="translate(7 12)" />
        <path d={d} fill={color} />
        <path d={d} transform="scale(.9)" fill="none" stroke={ink} strokeWidth={2.6} strokeDasharray="9 7" strokeLinecap="round" opacity=".8" className="pm-stitch" />
        {MOTIFS[motif]?.(ink)}
      </g>
    </svg>
  );
}
