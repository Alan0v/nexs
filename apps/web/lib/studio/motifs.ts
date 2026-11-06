import type { Motif, Patch } from '@nexs/stitch';
import { KNOT_POLYLINES, KNOT_STROKE_WIDTH } from '@/components/brand/knot-paths';

export const MOTIF_IDS = ['stripes', 'checker', 'knot'] as const;
export type MotifId = (typeof MOTIF_IDS)[number];

export const TILE_MODES = ['none', 'row', 'all'] as const;
export type TileMode = (typeof TILE_MODES)[number];

const KNOT_GRID = 20;
// The trefoil sits inside this part of its 256-unit box; cropping to it keeps the knot from
// shrinking into the middle of the grid.
const KNOT_FROM = 28;
const KNOT_SPAN = 200;
// A little thinner than the logo's stroke, so the strands stay distinct on a 20 x 20 grid.
const KNOT_REACH = (KNOT_STROKE_WIDTH / 2) * 0.75;

type Segment = readonly [x1: number, y1: number, x2: number, y2: number];

function knotSegments(): Segment[] {
  const out: Segment[] = [];
  for (const d of KNOT_POLYLINES) {
    const points = [...d.matchAll(/([\d.]+) ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
    for (let i = 1; i < points.length; i++) out.push([points[i - 1]![0], points[i - 1]![1], points[i]![0], points[i]![1]]);
  }
  return out;
}

function distanceToSegment(px: number, py: number, [x1, y1, x2, y2]: Segment): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

let knotMask: boolean[] | undefined;

/** The logo's three strands as a grid of stitches, rows from the bottom as crochet is worked. */
export function knotCells(): boolean[] {
  if (knotMask) return knotMask;
  const segments = knotSegments();
  const unit = KNOT_SPAN / KNOT_GRID;
  const mask: boolean[] = [];
  for (let row = 0; row < KNOT_GRID; row++) {
    for (let col = 0; col < KNOT_GRID; col++) {
      const x = KNOT_FROM + (col + 0.5) * unit;
      // SVG's y points down, a chart's rows count up.
      const y = KNOT_FROM + (KNOT_GRID - 1 - row + 0.5) * unit;
      mask.push(segments.some((segment) => distanceToSegment(x, y, segment) <= KNOT_REACH));
    }
  }
  knotMask = mask;
  return mask;
}

/** A pattern in the chosen patch (yarn and/or stitch); stitches it leaves out keep what is underneath. */
export function buildMotif(id: MotifId, patch: Patch): Motif {
  if (id === 'stripes') {
    // Two rows on, two rows off, across eight stitches so a single click makes a visible band.
    const cols = 8;
    const rows = 4;
    return { cols, rows, cells: Array.from({ length: cols * rows }, (_, i) => (Math.floor(i / cols) < 2 ? patch : null)) };
  }
  if (id === 'checker') {
    const cols = 8;
    const rows = 4;
    return {
      cols,
      rows,
      cells: Array.from({ length: cols * rows }, (_, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        return (Math.floor(col / 2) + Math.floor(row / 2)) % 2 === 0 ? patch : null;
      }),
    };
  }
  return { cols: KNOT_GRID, rows: KNOT_GRID, cells: knotCells().map((on) => (on ? patch : null)) };
}
