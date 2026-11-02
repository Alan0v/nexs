import { EMPTY, type StitchDesign } from './design';
import { STITCHES, STITCH_TYPES, type StitchType } from './stitches';
import type { PanelId } from './templates';

/**
 * Things a maker would push back on. None block an order: the shop confirms every custom piece,
 * and these tell the shopper (and the maker) early.
 * - many_colours_row: tapestry crochet carries every colour of a row inside the stitches; past 3 it gets stiff and bulky.
 * - busy_row: very many colour changes in one row.
 * - uneven_row: stitches of very different heights side by side make the row pucker.
 * - edge_texture: bobbles, popcorns and puffs on a panel edge get in the way of seaming.
 * - lone_stitch: a single stitch of a colour is hard to work neatly; it is usually embroidered on afterwards.
 */
export type WarningCode = 'many_colours_row' | 'busy_row' | 'uneven_row' | 'edge_texture' | 'lone_stitch';
export type DesignWarning = {
  code: WarningCode;
  severity: 'info' | 'warning';
  panelId: PanelId;
  /** 1-based row numbers as on a crochet chart (row 1 is the hem). Capped at 12. */
  rows: number[];
  /** How many rows or stitches are affected in total. */
  count: number;
};

export type DesignStats = {
  stitches: number;
  byYarn: Record<string, number>;
  byStitch: Partial<Record<StitchType, number>>;
  /** Rough worsted-weight estimate; the maker gives the real figure. */
  grams: Record<string, number>;
  colourChanges: number;
};

const MAX_COLOURS_PER_ROW = 3;
const MAX_CHANGES_PER_ROW = 12;
const LISTED_ROWS = 12;

export function analyze(design: StitchDesign): { stats: DesignStats; warnings: DesignWarning[] } {
  const stats: DesignStats = { stitches: 0, byYarn: {}, byStitch: {}, grams: {}, colourChanges: 0 };
  const warnings: DesignWarning[] = [];

  for (const p of design.panels) {
    const found: Record<WarningCode, number[]> = { many_colours_row: [], busy_row: [], uneven_row: [], edge_texture: [], lone_stitch: [] };
    let lone = 0;

    for (let r = 0; r < p.rows; r++) {
      const yarns = new Set<number>();
      let changes = 0;
      let lo = Infinity;
      let hi = -Infinity;
      let first = -1;
      let last = -1;
      let prevYarn = -1;

      for (let c = 0; c < p.cols; c++) {
        const i = r * p.cols + c;
        const y = p.yarn[i]!;
        if (y === EMPTY) {
          prevYarn = -1;
          continue;
        }
        const type = STITCH_TYPES[p.stitch[i]!]!;
        const info = STITCHES[type];
        const yarnId = design.palette[y]!;
        stats.stitches++;
        stats.byYarn[yarnId] = (stats.byYarn[yarnId] ?? 0) + 1;
        stats.byStitch[type] = (stats.byStitch[type] ?? 0) + 1;
        stats.grams[yarnId] = (stats.grams[yarnId] ?? 0) + info.grams;

        yarns.add(y);
        if (prevYarn >= 0 && prevYarn !== y) changes++;
        prevYarn = y;
        // Chains and slip stitches are lace and joins, and bobbles/popcorns/puffs are clusters worked
        // into single-crochet rows by design; none of them set the row height.
        if (info.height >= 1 && !info.textured) {
          lo = Math.min(lo, info.height);
          hi = Math.max(hi, info.height);
        }
        if (first < 0) first = i;
        last = i;

        const neighbours = [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].filter(([nc, nr]) => p.has(nc!, nr!));
        if (neighbours.length >= 2 && neighbours.every(([nc, nr]) => p.yarn[p.index(nc!, nr!)] !== y)) lone++;
      }

      stats.colourChanges += changes;
      if (yarns.size > MAX_COLOURS_PER_ROW) found.many_colours_row.push(r + 1);
      if (changes > MAX_CHANGES_PER_ROW) found.busy_row.push(r + 1);
      if (hi - lo >= 1) found.uneven_row.push(r + 1);
      if (first >= 0 && [first, last].some((i) => STITCHES[STITCH_TYPES[p.stitch[i]!]!].textured)) found.edge_texture.push(r + 1);
    }

    const severity: Record<WarningCode, DesignWarning['severity']> = {
      many_colours_row: 'warning',
      busy_row: 'warning',
      edge_texture: 'warning',
      uneven_row: 'info',
      lone_stitch: 'info',
    };
    for (const code of ['many_colours_row', 'busy_row', 'edge_texture', 'uneven_row'] as const) {
      const rows = found[code];
      if (rows.length) warnings.push({ code, severity: severity[code], panelId: p.id, rows: rows.slice(0, LISTED_ROWS), count: rows.length });
    }
    if (lone) warnings.push({ code: 'lone_stitch', severity: 'info', panelId: p.id, rows: [], count: lone });
  }

  for (const k of Object.keys(stats.grams)) stats.grams[k] = Math.round(stats.grams[k]!);
  return { stats, warnings };
}
