import { EMPTY, type CellChange, type Edit, type Panel, type StitchDesign } from './design';
import { STITCH_TYPES, type StitchType } from './stitches';
import type { PanelId } from './templates';

/** What to set on a cell. Omitted fields keep their value. */
export type Patch = { stitch?: StitchType; yarn?: string };
export type Coord = readonly [col: number, row: number];
export type Result = { design: StitchDesign; edit: Edit };

/** A small pattern to repeat; null cells leave the fabric underneath alone. */
export type Motif = { cols: number; rows: number; cells: readonly (Patch | null)[] };

/** Square brush of `size` stitches around `center`, optionally mirrored across the panel's centre column. */
export function brush(panel: Panel, center: Coord, size: number, mirror = false): Coord[] {
  const half = Math.floor((size - 1) / 2);
  const out: Coord[] = [];
  for (let dr = -half; dr < size - half; dr++) {
    for (let dc = -half; dc < size - half; dc++) {
      const col = center[0] + dc;
      out.push([col, center[1] + dr]);
      if (mirror) out.push([panel.cols - 1 - col, center[1] + dr]);
    }
  }
  return out;
}

export function paint(design: StitchDesign, panelId: PanelId, coords: readonly Coord[], patch: Patch): Result {
  const d = withPatchYarn(design, patch);
  const p = d.panel(panelId);
  const indices = coords.filter(([c, r]) => p.has(c, r)).map(([c, r]) => p.index(c, r));
  return change(d, panelId, indices, patch);
}

/** Flood fill: the connected stitches that look like the one at `start` (same stitch and yarn). */
export function fill(design: StitchDesign, panelId: PanelId, start: Coord, patch: Patch): Result {
  const d = withPatchYarn(design, patch);
  const p = d.panel(panelId);
  if (!p.has(start[0], start[1])) return { design: d, edit: { parts: [] } };
  const i0 = p.index(start[0], start[1]);
  const [s0, y0] = [p.stitch[i0], p.yarn[i0]];
  const seen = new Uint8Array(p.cols * p.rows);
  const stack = [i0];
  const hits: number[] = [];
  seen[i0] = 1;
  while (stack.length) {
    const i = stack.pop()!;
    hits.push(i);
    const col = i % p.cols;
    const row = (i - col) / p.cols;
    for (const [c, r] of [[col + 1, row], [col - 1, row], [col, row + 1], [col, row - 1]] as const) {
      if (!p.has(c, r)) continue;
      const j = p.index(c, r);
      if (!seen[j] && p.stitch[j] === s0 && p.yarn[j] === y0) {
        seen[j] = 1;
        stack.push(j);
      }
    }
  }
  return change(d, panelId, hits, patch);
}

/** Every stitch matching `match` (in one panel, or all) gets `patch`, e.g. swap one yarn for another. */
export function replace(design: StitchDesign, match: Patch, patch: Patch, panelId?: PanelId): Result {
  let d = withPatchYarn(design, patch);
  const ms = match.stitch === undefined ? -1 : STITCH_TYPES.indexOf(match.stitch);
  const my = match.yarn === undefined ? -1 : d.yarnIndex(match.yarn);
  if (match.yarn !== undefined && my < 0) return { design: d, edit: { parts: [] } };
  const parts: Edit['parts'] = [];
  for (const p of d.panels) {
    if (panelId && p.id !== panelId) continue;
    const indices: number[] = [];
    for (let i = 0; i < p.yarn.length; i++) {
      if (p.yarn[i] === EMPTY) continue;
      if ((ms < 0 || p.stitch[i] === ms) && (my < 0 || p.yarn[i] === my)) indices.push(i);
    }
    const r = change(d, p.id, indices, patch);
    d = r.design;
    parts.push(...r.edit.parts);
  }
  return { design: d, edit: { parts } };
}

/** Places a motif with its bottom-left at `at`; `tile` repeats it along the row or over the whole panel. */
export function stamp(design: StitchDesign, panelId: PanelId, motif: Motif, at: Coord, tile: 'none' | 'row' | 'all' = 'none'): Result {
  let d = design;
  for (const cell of motif.cells) if (cell?.yarn) d = d.withYarn(cell.yarn);
  const p = d.panel(panelId);
  const mod = (n: number, m: number) => ((n % m) + m) % m;
  const byPatch = new Map<string, { patch: Patch; indices: number[] }>();
  const rowFrom = tile === 'all' ? 0 : at[1];
  const rowTo = tile === 'all' ? p.rows : at[1] + motif.rows;
  const colFrom = tile === 'none' ? at[0] : 0;
  const colTo = tile === 'none' ? at[0] + motif.cols : p.cols;
  for (let r = rowFrom; r < rowTo; r++) {
    for (let c = colFrom; c < colTo; c++) {
      if (!p.has(c, r)) continue;
      const patch = motif.cells[mod(r - at[1], motif.rows) * motif.cols + mod(c - at[0], motif.cols)];
      if (!patch) continue;
      const key = `${patch.stitch ?? ''}|${patch.yarn ?? ''}`;
      const group = byPatch.get(key) ?? { patch, indices: [] };
      group.indices.push(p.index(c, r));
      byPatch.set(key, group);
    }
  }
  const changes: CellChange[] = [];
  for (const { patch, indices } of byPatch.values()) {
    const r = change(d, panelId, indices, patch);
    d = r.design;
    changes.push(...(r.edit.parts[0]?.changes ?? []));
  }
  return { design: d, edit: { parts: changes.length ? [{ panelId, changes }] : [] } };
}

function withPatchYarn(design: StitchDesign, patch: Patch) {
  return patch.yarn ? design.withYarn(patch.yarn) : design;
}

function change(design: StitchDesign, panelId: PanelId, indices: readonly number[], patch: Patch): Result {
  const p = design.panel(panelId);
  const s1 = patch.stitch === undefined ? -1 : STITCH_TYPES.indexOf(patch.stitch);
  const y1 = patch.yarn === undefined ? -1 : design.yarnIndex(patch.yarn);
  const changes: CellChange[] = [];
  const done = new Set<number>();
  for (const i of indices) {
    if (done.has(i) || p.yarn[i] === EMPTY) continue;
    done.add(i);
    const from = [p.stitch[i]!, p.yarn[i]!] as const;
    const to = [s1 < 0 ? from[0] : s1, y1 < 0 ? from[1] : y1] as const;
    if (from[0] !== to[0] || from[1] !== to[1]) changes.push({ i, from, to });
  }
  const edit: Edit = { parts: changes.length ? [{ panelId, changes }] : [] };
  return { design: design.apply(edit), edit };
}

/** Undo and redo of edits. */
export class History {
  private past: Edit[] = [];
  private future: Edit[] = [];

  constructor(private readonly limit = 200) {}

  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.future.length > 0;
  }

  record(edit: Edit) {
    if (!edit.parts.length) return;
    this.past.push(edit);
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
  }

  undo(design: StitchDesign): StitchDesign {
    const edit = this.past.pop();
    if (!edit) return design;
    this.future.push(edit);
    return design.revert(edit);
  }

  redo(design: StitchDesign): StitchDesign {
    const edit = this.future.pop();
    if (!edit) return design;
    this.past.push(edit);
    return design.apply(edit);
  }
}

/** Collects the many small edits of one drag into a single undo step. */
export class Stroke {
  private readonly cells = new Map<string, { panelId: PanelId; change: CellChange }>();

  add(edit: Edit) {
    for (const part of edit.parts) {
      for (const c of part.changes) {
        const key = `${part.panelId}:${c.i}`;
        const seen = this.cells.get(key);
        this.cells.set(key, { panelId: part.panelId, change: seen ? { ...seen.change, to: c.to } : c });
      }
    }
  }

  toEdit(): Edit {
    const parts = new Map<PanelId, CellChange[]>();
    for (const { panelId, change } of this.cells.values()) {
      if (change.from[0] === change.to[0] && change.from[1] === change.to[1]) continue;
      parts.set(panelId, [...(parts.get(panelId) ?? []), change]);
    }
    return { parts: [...parts].map(([panelId, changes]) => ({ panelId, changes })) };
  }
}
