import { z } from 'zod';
import type { StitchType } from './stitches';

const cm = (min: number, max: number) => z.number().min(min).max(max);

/** Body measurements in centimetres, as the shopper enters them. */
export const measurementsSchema = z.object({
  chest: cm(60, 160),
  length: cm(30, 95),
  sleeve: cm(25, 85).optional(),
  waist: cm(50, 160).optional(),
  hips: cm(60, 170).optional(),
  head: cm(44, 66).optional(),
});
export type Measurements = z.infer<typeof measurementsSchema>;
export type MeasurementKey = keyof Measurements;

/** Standard measurements behind the shop sizes; the studio pre-fills from these. */
export const SIZE_PRESETS: Record<'XS' | 'S' | 'M' | 'L' | 'XL', Required<Pick<Measurements, 'chest' | 'length' | 'sleeve' | 'head'>>> = {
  XS: { chest: 82, length: 56, sleeve: 57, head: 54 },
  S: { chest: 88, length: 58, sleeve: 58, head: 55 },
  M: { chest: 96, length: 60, sleeve: 59, head: 56 },
  L: { chest: 104, length: 62, sleeve: 60, head: 57 },
  XL: { chest: 112, length: 64, sleeve: 61, head: 58 },
};

/** Stitches and rows per 10 cm. Default is single crochet in worsted yarn. */
export const gaugeSchema = z.object({ stitches: z.number().min(6).max(40), rows: z.number().min(6).max(50) });
export type Gauge = z.infer<typeof gaugeSchema>;
export const DEFAULT_GAUGE: Gauge = { stitches: 16, rows: 18 };

export const PANEL_IDS = ['front', 'back', 'front-left', 'front-right', 'sleeve-left', 'sleeve-right', 'body'] as const;
export const panelIdSchema = z.enum(PANEL_IDS);
export type PanelId = z.infer<typeof panelIdSchema>;

/** Outline in a unit square, origin bottom-left, y up (the hem is row 0, as crochet is worked). */
type Outline = readonly (readonly [number, number])[];
type PanelTemplate = { id: PanelId; outline: Outline; size: (m: Measurements) => { width: number; height: number } };

export const TEMPLATE_IDS = ['sweater', 'cardigan', 'top', 'vest', 'tote', 'beanie'] as const;
export const templateIdSchema = z.enum(TEMPLATE_IDS);
export type TemplateId = z.infer<typeof templateIdSchema>;

export type GarmentTemplate = {
  id: TemplateId;
  baseStitch: StitchType;
  /** Measurements the shopper must give for this garment. */
  requires: readonly MeasurementKey[];
  panels: readonly PanelTemplate[];
};

const mirror = (o: Outline): Outline => o.map(([x, y]) => [1 - x, y] as const);
const rect: Outline = [[0, 0], [1, 0], [1, 1], [0, 1]];
const sweaterFront: Outline = [[0, 0], [1, 0], [1, 0.94], [0.64, 1], [0.6, 0.94], [0.55, 0.91], [0.5, 0.9], [0.45, 0.91], [0.4, 0.94], [0.36, 1], [0, 0.94]];
const sweaterBack: Outline = [[0, 0], [1, 0], [1, 0.94], [0.64, 1], [0.58, 0.98], [0.5, 0.97], [0.42, 0.98], [0.36, 1], [0, 0.94]];
const sleeve: Outline = [[0.2, 0], [0.8, 0], [1, 1], [0, 1]];
const cardiganLeft: Outline = [[0, 0], [1, 0], [1, 0.86], [0.92, 0.93], [0.8, 0.98], [0.72, 1], [0, 0.94]];
const topFront: Outline = [[0, 0], [1, 0], [1, 0.7], [0.86, 1], [0.7, 1], [0.6, 0.86], [0.5, 0.82], [0.4, 0.86], [0.3, 1], [0.14, 1], [0, 0.7]];
const topBack: Outline = [[0, 0], [1, 0], [1, 0.7], [0.86, 1], [0.7, 1], [0.6, 0.95], [0.5, 0.94], [0.4, 0.95], [0.3, 1], [0.14, 1], [0, 0.7]];
const vestFront: Outline = [[0, 0], [1, 0], [1, 0.74], [0.8, 1], [0.62, 1], [0.5, 0.6], [0.38, 1], [0.2, 1], [0, 0.74]];

// 8 cm of ease around the chest; the upper arm is estimated from the chest.
const bodyPanel = (m: Measurements) => ({ width: m.chest / 2 + 4, height: m.length });
const sleevePanel = (m: Measurements) => ({ width: m.chest * 0.36, height: m.sleeve ?? 58 });

export const TEMPLATES: Record<TemplateId, GarmentTemplate> = {
  sweater: {
    id: 'sweater',
    baseStitch: 'sc',
    requires: ['chest', 'length', 'sleeve'],
    panels: [
      { id: 'front', outline: sweaterFront, size: bodyPanel },
      { id: 'back', outline: sweaterBack, size: bodyPanel },
      { id: 'sleeve-left', outline: sleeve, size: sleevePanel },
      { id: 'sleeve-right', outline: sleeve, size: sleevePanel },
    ],
  },
  cardigan: {
    id: 'cardigan',
    baseStitch: 'sc',
    requires: ['chest', 'length', 'sleeve'],
    panels: [
      // Each front is half the body plus a 2 cm button band.
      { id: 'front-left', outline: cardiganLeft, size: (m) => ({ width: m.chest / 4 + 4, height: m.length }) },
      { id: 'front-right', outline: mirror(cardiganLeft), size: (m) => ({ width: m.chest / 4 + 4, height: m.length }) },
      { id: 'back', outline: sweaterBack, size: bodyPanel },
      { id: 'sleeve-left', outline: sleeve, size: sleevePanel },
      { id: 'sleeve-right', outline: sleeve, size: sleevePanel },
    ],
  },
  top: {
    id: 'top',
    baseStitch: 'sc',
    requires: ['chest', 'length'],
    panels: [
      { id: 'front', outline: topFront, size: (m) => ({ width: m.chest / 2 + 2, height: m.length * 0.75 }) },
      { id: 'back', outline: topBack, size: (m) => ({ width: m.chest / 2 + 2, height: m.length * 0.75 }) },
    ],
  },
  vest: {
    id: 'vest',
    baseStitch: 'sc',
    requires: ['chest', 'length'],
    panels: [
      { id: 'front', outline: vestFront, size: bodyPanel },
      { id: 'back', outline: sweaterBack, size: bodyPanel },
    ],
  },
  tote: {
    id: 'tote',
    baseStitch: 'sc',
    requires: [],
    panels: [
      { id: 'front', outline: rect, size: () => ({ width: 38, height: 40 }) },
      { id: 'back', outline: rect, size: () => ({ width: 38, height: 40 }) },
    ],
  },
  beanie: {
    id: 'beanie',
    baseStitch: 'sc',
    requires: ['head'],
    // Worked flat and seamed into a tube; 8% negative ease so it hugs the head.
    panels: [{ id: 'body', outline: rect, size: (m) => ({ width: (m.head ?? 56) * 0.92, height: 22 }) }],
  },
};

/** Grids larger than this would be unworkable in the editor and are not realistic garments. */
export const MAX_GRID = 200;

/** Grid size and stitch mask for one panel. Cells whose centre falls inside the outline exist. */
export function rasterizePanel(panel: PanelTemplate, measurements: Measurements, gauge: Gauge) {
  const { width, height } = panel.size(measurements);
  const cols = clamp(Math.round((width * gauge.stitches) / 10), 4, MAX_GRID);
  const rows = clamp(Math.round((height * gauge.rows) / 10), 4, MAX_GRID);
  const mask = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      mask[r * cols + c] = inside((c + 0.5) / cols, (r + 0.5) / rows, panel.outline) ? 1 : 0;
    }
  }
  return { cols, rows, mask };
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Even-odd ray casting. */
function inside(x: number, y: number, outline: Outline): boolean {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [xi, yi] = outline[i]!;
    const [xj, yj] = outline[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
