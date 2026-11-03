import { z } from 'zod';

/** Crochet stitches the studio offers. Order is part of the saved format: append only. */
export const STITCH_TYPES = ['sc', 'hdc', 'dc', 'tr', 'ch', 'sl', 'puff', 'bobble', 'popcorn'] as const;
export const stitchTypeSchema = z.enum(STITCH_TYPES);
export type StitchType = z.infer<typeof stitchTypeSchema>;

export type StitchInfo = {
  /** Height in single-crochet units; rows that mix very different heights pucker. */
  height: number;
  /**
   * Rough yarn weight per stitch in worsted yarn, for estimates only. Worsted single-crochet fabric
   * weighs about 650 g/m²; at the default 16 × 18 gauge that is ~0.023 g a stitch. Taller and
   * clustered stitches use proportionally more.
   */
  grams: number;
  /** Raised stitches (bobble, popcorn, puff) are hard to seam at a panel edge. */
  textured: boolean;
  /** Standard chart symbol in a unit box centred on 0,0 (SVG y points down). */
  symbol: { d: string; fill: boolean };
};

const POST = 'M0 -0.4V0.4M-0.26 -0.4H0.26';

export const STITCHES: Record<StitchType, StitchInfo> = {
  sc: { height: 1, grams: 0.023, textured: false, symbol: { d: 'M-0.28 -0.28L0.28 0.28M0.28 -0.28L-0.28 0.28', fill: false } },
  hdc: { height: 1.5, grams: 0.03, textured: false, symbol: { d: POST, fill: false } },
  dc: { height: 2, grams: 0.037, textured: false, symbol: { d: `${POST}M-0.22 0.08L0.22 -0.12`, fill: false } },
  tr: { height: 3, grams: 0.05, textured: false, symbol: { d: `${POST}M-0.22 0.16L0.22 -0.04M-0.22 -0.06L0.22 -0.26`, fill: false } },
  ch: { height: 0.5, grams: 0.01, textured: false, symbol: { d: 'M-0.36 0A0.36 0.2 0 1 0 0.36 0A0.36 0.2 0 1 0 -0.36 0Z', fill: false } },
  sl: { height: 0.25, grams: 0.012, textured: false, symbol: { d: 'M-0.11 0A0.11 0.11 0 1 0 0.11 0A0.11 0.11 0 1 0 -0.11 0Z', fill: true } },
  puff: { height: 2, grams: 0.07, textured: true, symbol: { d: 'M0 0.4C-0.3 0.1 -0.22 -0.34 0 -0.4C0.22 -0.34 0.3 0.1 0 0.4Z', fill: false } },
  bobble: { height: 2, grams: 0.09, textured: true, symbol: { d: 'M0 0.36C-0.32 0.2 -0.32 -0.2 0 -0.36C0.32 -0.2 0.32 0.2 0 0.36Z', fill: true } },
  popcorn: { height: 2, grams: 0.1, textured: true, symbol: { d: 'M-0.3 0.3L-0.3 -0.1L0 -0.38L0.3 -0.1L0.3 0.3Z', fill: false } },
};
