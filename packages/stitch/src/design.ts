import { z } from 'zod';
import { STITCH_TYPES, type StitchType } from './stitches';
import {
  DEFAULT_GAUGE,
  MAX_GRID,
  TEMPLATES,
  gaugeSchema,
  measurementsSchema,
  panelIdSchema,
  rasterizePanel,
  templateIdSchema,
  type Gauge,
  type Measurements,
  type PanelId,
  type TemplateId,
} from './templates';

/** Yarn index meaning "no stitch here" (outside the panel outline). */
export const EMPTY = 255;
const MAX_PALETTE = 24;

const yarnIdSchema = z.string().min(1).max(64);

/**
 * Saved form of a design. Cells are run-length encoded row by row from the hem:
 * `stitch.yarn*count` per run (`*1` omitted), `_*count` for cells outside the outline.
 */
export const stitchDesignDataSchema = z.object({
  version: z.literal(1),
  templateId: templateIdSchema,
  gauge: gaugeSchema,
  measurements: measurementsSchema,
  palette: z.array(yarnIdSchema).min(1).max(MAX_PALETTE),
  panels: z
    .array(
      z.object({
        id: panelIdSchema,
        cols: z.number().int().min(4).max(MAX_GRID),
        rows: z.number().int().min(4).max(MAX_GRID),
        cells: z.string().max(400_000),
      }),
    )
    .min(1)
    .max(6),
});
export type StitchDesignData = z.infer<typeof stitchDesignDataSchema>;

export type Cell = { stitch: StitchType; yarn: string };

export class StitchError extends Error {
  constructor(
    readonly code: 'missing_measurement' | 'bad_cells' | 'unknown_panel' | 'palette_full' | 'bad_motif',
    message: string,
  ) {
    super(message);
    this.name = 'StitchError';
  }
}

/** One crocheted piece. Index = row * cols + col; row 0 is the hem, worked first. */
export class Panel {
  constructor(
    readonly id: PanelId,
    readonly cols: number,
    readonly rows: number,
    readonly stitch: Uint8Array,
    readonly yarn: Uint8Array,
  ) {}

  index(col: number, row: number): number {
    return row * this.cols + col;
  }

  has(col: number, row: number): boolean {
    return col >= 0 && row >= 0 && col < this.cols && row < this.rows && this.yarn[this.index(col, row)] !== EMPTY;
  }

  get stitchCount(): number {
    let n = 0;
    for (const y of this.yarn) if (y !== EMPTY) n++;
    return n;
  }
}

export class StitchDesign {
  private constructor(
    readonly templateId: TemplateId,
    readonly gauge: Gauge,
    readonly measurements: Measurements,
    readonly palette: readonly string[],
    readonly panels: readonly Panel[],
  ) {}

  /** A blank garment sized from the measurements, every stitch in the template's base stitch and `baseYarn`. */
  static create(input: { templateId: TemplateId; measurements: Measurements; baseYarn: string; gauge?: Gauge }): StitchDesign {
    const template = TEMPLATES[input.templateId];
    const measurements = measurementsSchema.parse(input.measurements);
    const missing = template.requires.find((k) => measurements[k] === undefined);
    if (missing) throw new StitchError('missing_measurement', `${input.templateId} needs ${missing}`);
    const gauge = gaugeSchema.parse(input.gauge ?? DEFAULT_GAUGE);
    const base = STITCH_TYPES.indexOf(template.baseStitch);

    const panels = template.panels.map((p) => {
      const { cols, rows, mask } = rasterizePanel(p, measurements, gauge);
      const stitch = new Uint8Array(cols * rows).fill(base);
      const yarn = mask.map((m) => (m ? 0 : EMPTY));
      return new Panel(p.id, cols, rows, stitch, yarn);
    });
    return new StitchDesign(input.templateId, gauge, measurements, [input.baseYarn], panels);
  }

  static fromData(raw: unknown): StitchDesign {
    const data = stitchDesignDataSchema.parse(raw);
    const panels = data.panels.map((p) => {
      const { stitch, yarn } = decodeCells(p.cells, p.cols * p.rows, data.palette.length);
      return new Panel(p.id, p.cols, p.rows, stitch, yarn);
    });
    return new StitchDesign(data.templateId, data.gauge, data.measurements, data.palette, panels);
  }

  toData(): StitchDesignData {
    return {
      version: 1,
      templateId: this.templateId,
      gauge: this.gauge,
      measurements: this.measurements,
      palette: [...this.palette],
      panels: this.panels.map((p) => ({ id: p.id, cols: p.cols, rows: p.rows, cells: encodeCells(p) })),
    };
  }

  panel(id: PanelId): Panel {
    const p = this.panels.find((x) => x.id === id);
    if (!p) throw new StitchError('unknown_panel', `${this.templateId} has no ${id} panel`);
    return p;
  }

  cell(panelId: PanelId, col: number, row: number): Cell | null {
    const p = this.panel(panelId);
    if (!p.has(col, row)) return null;
    const i = p.index(col, row);
    return { stitch: STITCH_TYPES[p.stitch[i]!]!, yarn: this.palette[p.yarn[i]!]! };
  }

  yarnIndex(yarnId: string): number {
    return this.palette.indexOf(yarnId);
  }

  /** The same design with `yarnId` available to paint with. Not an undoable edit: unused yarns are harmless. */
  withYarn(yarnId: string): StitchDesign {
    if (this.palette.includes(yarnId)) return this;
    if (this.palette.length >= MAX_PALETTE) throw new StitchError('palette_full', `At most ${MAX_PALETTE} yarns`);
    return new StitchDesign(this.templateId, this.gauge, this.measurements, [...this.palette, yarnIdSchema.parse(yarnId)], this.panels);
  }

  apply(edit: Edit): StitchDesign {
    return this.write(edit, 'to');
  }

  revert(edit: Edit): StitchDesign {
    return this.write(edit, 'from');
  }

  private write(edit: Edit, side: 'from' | 'to'): StitchDesign {
    if (!edit.parts.length) return this;
    const panels = this.panels.map((p) => {
      const part = edit.parts.find((x) => x.panelId === p.id);
      if (!part) return p;
      const stitch = p.stitch.slice();
      const yarn = p.yarn.slice();
      for (const c of part.changes) {
        stitch[c.i] = c[side][0];
        yarn[c.i] = c[side][1];
      }
      return new Panel(p.id, p.cols, p.rows, stitch, yarn);
    });
    return new StitchDesign(this.templateId, this.gauge, this.measurements, this.palette, panels);
  }
}

/** One cell's stitch and yarn index before and after an edit. */
export type CellChange = { i: number; from: readonly [number, number]; to: readonly [number, number] };
/** An undoable change, possibly spanning several panels. */
export type Edit = { parts: { panelId: PanelId; changes: CellChange[] }[] };

function encodeCells(p: Panel): string {
  const runs: string[] = [];
  let prev = '';
  let count = 0;
  const flush = () => count && runs.push(count === 1 ? prev : `${prev}*${count}`);
  for (let i = 0; i < p.yarn.length; i++) {
    const key = p.yarn[i] === EMPTY ? '_' : `${p.stitch[i]}.${p.yarn[i]}`;
    if (key === prev) count++;
    else {
      flush();
      prev = key;
      count = 1;
    }
  }
  flush();
  return runs.join(',');
}

function decodeCells(encoded: string, size: number, paletteSize: number) {
  const stitch = new Uint8Array(size);
  const yarn = new Uint8Array(size);
  let at = 0;
  for (const run of encoded.split(',')) {
    const m = /^(?:_|(\d+)\.(\d+))(?:\*(\d+))?$/.exec(run);
    if (!m) throw new StitchError('bad_cells', `Bad run "${run.slice(0, 20)}"`);
    const s = m[1] === undefined ? 0 : Number(m[1]);
    const y = m[2] === undefined ? EMPTY : Number(m[2]);
    const n = m[3] === undefined ? 1 : Number(m[3]);
    if (s >= STITCH_TYPES.length || (y !== EMPTY && y >= paletteSize) || n < 1 || at + n > size) {
      throw new StitchError('bad_cells', 'Cell data does not match the panel or palette');
    }
    stitch.fill(s, at, at + n);
    yarn.fill(y, at, at + n);
    at += n;
  }
  if (at !== size) throw new StitchError('bad_cells', `Expected ${size} cells, got ${at}`);
  return { stitch, yarn };
}
