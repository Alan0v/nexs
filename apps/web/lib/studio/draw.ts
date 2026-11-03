import { EMPTY, STITCHES, STITCH_TYPES, type Panel, type StitchType } from '@nexs/stitch';
import { SYMBOL_SCALE, visibleCells, type Cell, type Size, type View } from './view';

export type Theme = { ink: string; mark: string };

/** Canvas colours come from the page's tokens; a canvas cannot read CSS variables itself. */
export function readTheme(): Theme {
  const css = getComputedStyle(document.documentElement);
  return {
    ink: css.getPropertyValue('--color-coal').trim() || '#1c1c1c',
    mark: css.getPropertyValue('--color-midnight').trim() || '#4f46e5',
  };
}

export type DrawInput = {
  ctx: CanvasRenderingContext2D;
  size: Size;
  dpr: number;
  panel: Panel;
  /** Yarn colour per palette index. */
  fills: readonly string[];
  view: View;
  mode: 'colour' | 'chart';
  theme: Theme;
  /** 0-based rows to flag. */
  highlightRows?: readonly number[];
  /** Stitches to outline: the brush footprint under the pointer, or the keyboard cursor. */
  outline?: readonly Cell[];
  /** Draw the line the mirrored brush reflects across. */
  mirrorGuide?: boolean;
  gridLines?: boolean;
};

/** A light version of a yarn colour, so the dark chart symbols read on every yarn. */
export function tintOf(hex: string, amount = 0.74): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (channel: number) => Math.round(channel + (255 - channel) * amount);
  return `rgb(${mix((n >> 16) & 255)} ${mix((n >> 8) & 255)} ${mix(n & 255)})`;
}

const symbolPaths = new Map<StitchType, Path2D>();
export function symbolPath(type: StitchType): Path2D {
  let path = symbolPaths.get(type);
  if (!path) {
    path = new Path2D(STITCHES[type].symbol.d);
    symbolPaths.set(type, path);
  }
  return path;
}

/**
 * Paints one panel. Colour view merges equal neighbours into one rectangle per run, which is both
 * quick and free of the hairline gaps separate squares leave. Chart view adds the crochet symbols
 * and row numbers once there is room for them. Pixel edges are rounded so runs butt together.
 */
export function drawPanel(input: DrawInput) {
  const { ctx, size, dpr, panel, fills, view, mode, theme } = input;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size.width * dpr, size.height * dpr);

  const s = view.scale;
  const { cols, rows } = panel;
  const x = (col: number) => Math.round((view.tx + col * s) * dpr);
  const y = (row: number) => Math.round((view.ty + (rows - row) * s) * dpr);
  const { c0, c1, r0, r1 } = visibleCells(view, cols, rows, size);
  if (c1 < c0 || r1 < r0) return;

  const chart = mode === 'chart';
  const colours = chart ? fills.map((hex) => tintOf(hex)) : fills;

  for (let r = r0; r <= r1; r++) {
    let c = c0;
    while (c <= c1) {
      const yarn = panel.yarn[r * cols + c]!;
      let end = c + 1;
      while (end <= c1 && panel.yarn[r * cols + end] === yarn) end++;
      if (yarn !== EMPTY) {
        ctx.fillStyle = colours[yarn] ?? '#9ca3af';
        ctx.fillRect(x(c), y(r + 1), x(end) - x(c), y(r) - y(r + 1));
      }
      c = end;
    }
  }

  if (input.gridLines ?? s >= 6) drawGrid(input, c0, c1, r0, r1);
  drawEdges(input, c0, c1, r0, r1);
  if (chart && s >= SYMBOL_SCALE) drawSymbols(input, c0, c1, r0, r1);
  if (chart && s >= 4) drawRowNumbers(input, r0, r1);

  if (input.highlightRows?.length) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const row of input.highlightRows) {
      if (row < r0 || row > r1) continue;
      ctx.fillStyle = 'rgb(245 158 11 / .38)';
      ctx.fillRect(x(0), y(row + 1), x(cols) - x(0), y(row) - y(row + 1));
      ctx.fillStyle = theme.mark;
      ctx.fillRect(x(0), y(row + 1), x(cols) - x(0), Math.max(1, dpr));
      ctx.fillRect(x(0), y(row) - Math.max(1, dpr), x(cols) - x(0), Math.max(1, dpr));
    }
  }

  if (input.mirrorGuide) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = theme.mark;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    const gx = view.tx + (cols / 2) * s;
    ctx.beginPath();
    ctx.moveTo(gx, view.ty - 6);
    ctx.lineTo(gx, view.ty + rows * s + 6);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (input.outline?.length) drawOutline(input);
}

function drawGrid(input: DrawInput, c0: number, c1: number, r0: number, r1: number) {
  const { ctx, panel, view, dpr, theme } = input;
  const { rows } = panel;
  const s = view.scale;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.strokeStyle = theme.ink;
  ctx.globalAlpha = 0.13;
  ctx.lineWidth = 1;
  ctx.beginPath();
  // Only the edges of stitches that exist: right and top of each, plus left/bottom where a run starts.
  for (let r = r0; r <= r1; r++) {
    const top = view.ty + (rows - 1 - r) * s;
    for (let c = c0; c <= c1; c++) {
      if (!panel.has(c, r)) continue;
      const left = view.tx + c * s;
      ctx.moveTo(left + s, top);
      ctx.lineTo(left + s, top + s);
      ctx.moveTo(left, top);
      ctx.lineTo(left + s, top);
      if (!panel.has(c - 1, r)) {
        ctx.moveTo(left, top);
        ctx.lineTo(left, top + s);
      }
      if (!panel.has(c, r - 1)) {
        ctx.moveTo(left, top + s);
        ctx.lineTo(left + s, top + s);
      }
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The garment's outline, so a pale yarn still shows against the pale canvas at any zoom. */
function drawEdges(input: DrawInput, c0: number, c1: number, r0: number, r1: number) {
  const { ctx, panel, view, dpr, theme } = input;
  const s = view.scale;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.strokeStyle = theme.ink;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'square';
  ctx.beginPath();
  const edge = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  };
  for (let r = r0; r <= r1; r++) {
    const top = view.ty + (panel.rows - 1 - r) * s;
    for (let c = c0; c <= c1; c++) {
      if (!panel.has(c, r)) continue;
      const left = view.tx + c * s;
      if (!panel.has(c - 1, r)) edge(left, top, left, top + s);
      if (!panel.has(c + 1, r)) edge(left + s, top, left + s, top + s);
      if (!panel.has(c, r + 1)) edge(left, top, left + s, top);
      if (!panel.has(c, r - 1)) edge(left, top + s, left + s, top + s);
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawSymbols(input: DrawInput, c0: number, c1: number, r0: number, r1: number) {
  const { ctx, panel, view, dpr, theme } = input;
  const s = view.scale;
  ctx.strokeStyle = theme.ink;
  ctx.fillStyle = theme.ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 0.82;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const i = r * panel.cols + c;
      if (panel.yarn[i] === EMPTY) continue;
      const type = STITCH_TYPES[panel.stitch[i]!]!;
      const cx = view.tx + (c + 0.5) * s;
      const cy = view.ty + (panel.rows - r - 0.5) * s;
      // The symbol lives in a unit box, so the line width is given in units of one stitch.
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * cx, dpr * cy);
      ctx.lineWidth = Math.max(1.2, s * 0.075) / s;
      const path = symbolPath(type);
      ctx.stroke(path);
      if (STITCHES[type].symbol.fill) ctx.fill(path);
    }
  }
  ctx.globalAlpha = 1;
}

/** Row numbers at the side each row is worked from: row 1 starts on the right, row 2 on the left. */
function drawRowNumbers(input: DrawInput, r0: number, r1: number) {
  const { ctx, panel, view, dpr, theme } = input;
  const s = view.scale;
  const every = s >= SYMBOL_SCALE ? 1 : 5;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = theme.ink;
  ctx.globalAlpha = 0.6;
  ctx.font = `${Math.min(13, Math.max(8, s * 0.62))}px ui-monospace, monospace`;
  ctx.textBaseline = 'middle';
  // Numbers are Latin digits in a drawing, so the page direction must not reorder them.
  ctx.direction = 'ltr';
  for (let r = r0; r <= r1; r++) {
    const n = r + 1;
    if (n % every !== 0 && n !== 1) continue;
    const startsRight = n % 2 === 1;
    ctx.textAlign = startsRight ? 'left' : 'right';
    const px = startsRight ? view.tx + (panel.cols + 0.4) * s : view.tx - 0.4 * s;
    ctx.fillText(String(n), px, view.ty + (panel.rows - r - 0.5) * s);
  }
  ctx.globalAlpha = 1;
}

function drawOutline({ ctx, view, dpr, outline, panel, theme }: DrawInput) {
  if (!outline) return;
  const s = view.scale;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // A light halo under a dark line, so the outline shows on any yarn.
  for (const [width, colour] of [[4, 'rgb(255 255 255 / .9)'], [2, theme.mark]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    for (const [c, r] of outline) {
      if (c < 0 || r < 0 || c >= panel.cols || r >= panel.rows) continue;
      ctx.strokeRect(view.tx + c * s + 1, view.ty + (panel.rows - 1 - r) * s + 1, s - 2, s - 2);
    }
  }
}
