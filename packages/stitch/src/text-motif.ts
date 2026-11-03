import { z } from 'zod';
import { StitchError } from './design';
import type { Motif, Patch } from './edits';
import { stitchTypeSchema } from './stitches';

export const MAX_MOTIF = 24;
const LEAVE = '.';

/**
 * A motif written as text, one character per stitch, top row first (as people draw):
 * letters map to the legend, `.` leaves the fabric underneath alone. This is what the AI
 * pattern designer returns; it is easy for a model to keep rows aligned in this form.
 */
export const textMotifSchema = z.object({
  name: z.string().trim().min(1).max(60),
  rows: z.array(z.string().min(1).max(MAX_MOTIF)).min(1).max(MAX_MOTIF),
  legend: z
    .array(z.object({ symbol: z.string().regex(/^[A-Z]$/), yarn: z.string().min(1).max(64), stitch: stitchTypeSchema }))
    .min(1)
    .max(8),
  /** none: one motif; row: a band repeated along the row; all: an all-over pattern. */
  tile: z.enum(['none', 'row', 'all']),
});
export type TextMotif = z.infer<typeof textMotifSchema>;

/** The same shape as JSON Schema, for constraining model output. Yarn ids are the allowed set. */
export function textMotifJsonSchema(yarnIds: readonly string[]) {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['name', 'rows', 'legend', 'tile'],
    properties: {
      name: { type: 'string' },
      rows: { type: 'array', items: { type: 'string' } },
      legend: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['symbol', 'yarn', 'stitch'],
          properties: {
            symbol: { type: 'string' },
            yarn: { type: 'string', enum: [...yarnIds] },
            stitch: { type: 'string', enum: [...stitchTypeSchema.options] },
          },
        },
      },
      tile: { type: 'string', enum: ['none', 'row', 'all'] },
    },
  } as const;
}

/**
 * Checks a text motif strictly and turns it into a stampable Motif (rows bottom-up, as the grid is).
 * Throws StitchError('bad_motif') with a reason a developer can read.
 */
export function motifFromText(raw: unknown, allowedYarns: readonly string[]): { motif: Motif; tile: TextMotif['tile']; name: string } {
  const parsed = textMotifSchema.safeParse(raw);
  if (!parsed.success) throw new StitchError('bad_motif', `Motif does not match the format: ${parsed.error.issues[0]?.message ?? ''}`);
  const { rows, legend, tile, name } = parsed.data;

  const cols = rows[0]!.length;
  if (rows.some((r) => r.length !== cols)) throw new StitchError('bad_motif', 'Rows have different lengths');

  const bySymbol = new Map<string, Patch>();
  for (const entry of legend) {
    if (bySymbol.has(entry.symbol)) throw new StitchError('bad_motif', `Symbol ${entry.symbol} is defined twice`);
    if (!allowedYarns.includes(entry.yarn)) throw new StitchError('bad_motif', `Yarn ${entry.yarn} is not available`);
    bySymbol.set(entry.symbol, { yarn: entry.yarn, stitch: entry.stitch });
  }

  const cells: (Patch | null)[] = [];
  let used = 0;
  // Text is top row first; the grid is worked from the hem up.
  for (const row of [...rows].reverse()) {
    for (const ch of row) {
      if (ch === LEAVE) {
        cells.push(null);
        continue;
      }
      const patch = bySymbol.get(ch);
      if (!patch) throw new StitchError('bad_motif', `Symbol ${ch} is not in the legend`);
      cells.push(patch);
      used++;
    }
  }
  if (!used) throw new StitchError('bad_motif', 'The motif is empty');
  return { motif: { cols, rows: rows.length, cells }, tile, name };
}
