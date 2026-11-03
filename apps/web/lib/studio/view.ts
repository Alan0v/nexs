/**
 * Where a panel sits on the editor canvas. Everything is in CSS pixels; the grid is drawn with
 * `scale` pixels per stitch and its top-left corner at (tx, ty). Row 0 is the hem, at the bottom.
 */
export type View = { scale: number; tx: number; ty: number };

export type Size = { width: number; height: number };
export type Cell = readonly [col: number, row: number];

export const MIN_SCALE = 2;
export const MAX_SCALE = 56;
/** Stitches wide of margin each side for the row numbers of the chart view. */
export const GUTTER_CELLS = 2.6;
/** Below this many pixels per stitch, symbols and row numbers would only be noise. */
export const SYMBOL_SCALE = 9;

const clampScale = (scale: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

/** The whole panel, centred, with a little air around it. */
export function fitView(cols: number, rows: number, { width, height }: Size, gutter: number, padding = 16): View {
  const scale = clampScale(Math.min((width - padding * 2) / (cols + gutter * 2), (height - padding * 2) / rows));
  return { scale, tx: (width - cols * scale) / 2, ty: (height - rows * scale) / 2 };
}

/** Zooms by `factor` keeping the point (px, py) of the canvas where it is. */
export function zoomAt(view: View, factor: number, px: number, py: number): View {
  const scale = clampScale(view.scale * factor);
  const k = scale / view.scale;
  return { scale, tx: px - (px - view.tx) * k, ty: py - (py - view.ty) * k };
}

/** The stitch under a canvas point. May lie outside the grid; callers check. */
export function cellAt(view: View, rows: number, px: number, py: number): Cell {
  const col = Math.floor((px - view.tx) / view.scale);
  const fromTop = Math.floor((py - view.ty) / view.scale);
  return [col, rows - 1 - fromTop];
}

/** The range of stitches that can be on screen, clipped to the grid. */
export function visibleCells(view: View, cols: number, rows: number, { width, height }: Size) {
  const c0 = Math.max(0, Math.floor(-view.tx / view.scale));
  const c1 = Math.min(cols - 1, Math.floor((width - view.tx) / view.scale));
  const topRow = Math.max(0, Math.floor(-view.ty / view.scale));
  const bottomRow = Math.min(rows - 1, Math.floor((height - view.ty) / view.scale));
  return { c0, c1, r0: rows - 1 - bottomRow, r1: rows - 1 - topRow };
}

/** Pans just enough to bring a stitch fully into view. */
export function revealCell(view: View, rows: number, [col, row]: Cell, { width, height }: Size, margin = 8): View {
  const x = view.tx + col * view.scale;
  const y = view.ty + (rows - 1 - row) * view.scale;
  let { tx, ty } = view;
  if (x < margin) tx += margin - x;
  else if (x + view.scale > width - margin) tx -= x + view.scale - (width - margin);
  if (y < margin) ty += margin - y;
  else if (y + view.scale > height - margin) ty -= y + view.scale - (height - margin);
  return { ...view, tx, ty };
}

/** Keeps part of the panel on screen so it cannot be dragged out of reach. */
export function keepInReach(view: View, cols: number, rows: number, { width, height }: Size): View {
  const keep = 48;
  const w = cols * view.scale;
  const h = rows * view.scale;
  return {
    ...view,
    tx: Math.min(width - keep, Math.max(keep - w, view.tx)),
    ty: Math.min(height - keep, Math.max(keep - h, view.ty)),
  };
}

/** Stitches on the straight line between two stitches (Bresenham), so a fast drag leaves no gaps. */
export function lineBetween([c0, r0]: Cell, [c1, r1]: Cell): Cell[] {
  const out: Cell[] = [];
  const dc = Math.abs(c1 - c0);
  const dr = Math.abs(r1 - r0);
  const sc = c0 < c1 ? 1 : -1;
  const sr = r0 < r1 ? 1 : -1;
  let err = dc - dr;
  let [c, r] = [c0, r0];
  for (;;) {
    out.push([c, r]);
    if (c === c1 && r === r1) return out;
    const e2 = 2 * err;
    if (e2 > -dr) {
      err -= dr;
      c += sc;
    }
    if (e2 < dc) {
      err += dc;
      r += sr;
    }
  }
}
