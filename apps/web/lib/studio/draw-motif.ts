import { STITCHES, type Motif } from '@nexs/stitch';
import { symbolPath } from './draw';

/** Cells at least this wide get their chart symbol; smaller ones would only be a smudge. */
const SYMBOL_MIN_CELL = 14;
const MIN_CELL = 6;
const MAX_CELL = 32;

/** The largest whole-pixel cell that fits the motif into the box, so edges stay crisp. */
export function previewCellSize(motif: Motif, maxWidth = 260, maxHeight = 180): number {
  const fit = Math.floor(Math.min(maxWidth / motif.cols, maxHeight / motif.rows));
  return Math.max(MIN_CELL, Math.min(MAX_CELL, fit));
}

/** Relative brightness, so a symbol can be drawn dark on a pale yarn and pale on a dark one. */
function isPale(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.6;
}

type Colours = { ink: string; paper: string };

/**
 * Draws a motif the way the editor's colour view does (rows are stored from the bottom, so the
 * last row is drawn first). Stitches the motif leaves alone show as a faint dot on paper.
 */
export function drawMotifPreview(ctx: CanvasRenderingContext2D, motif: Motif, cell: number, dpr: number, hexOf: (yarnId: string) => string, { ink, paper }: Colours) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, motif.cols * cell, motif.rows * cell);
  const symbols = cell >= SYMBOL_MIN_CELL;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  motif.cells.forEach((patch, i) => {
    const x = (i % motif.cols) * cell;
    const y = (motif.rows - 1 - Math.floor(i / motif.cols)) * cell;
    if (!patch) {
      ctx.fillStyle = paper;
      ctx.fillRect(x, y, cell, cell);
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(x + cell / 2, y + cell / 2, Math.max(1, cell * 0.06), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    const hex = hexOf(patch.yarn ?? '');
    ctx.fillStyle = hex;
    ctx.fillRect(x, y, cell, cell);
    if (!symbols || !patch.stitch) return;

    const type = patch.stitch;
    const colour = isPale(hex) ? ink : paper;
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    // The symbol lives in a unit box, so the line width is given in units of one stitch.
    ctx.setTransform(dpr * cell, 0, 0, dpr * cell, dpr * (x + cell / 2), dpr * (y + cell / 2));
    ctx.lineWidth = 0.075;
    const path = symbolPath(type);
    ctx.stroke(path);
    if (STITCHES[type].symbol.fill) ctx.fill(path);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  });

  // Hairlines between cells so runs of one yarn still read as separate stitches.
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 0; c <= motif.cols; c++) {
    ctx.moveTo(c * cell + 0.5, 0);
    ctx.lineTo(c * cell + 0.5, motif.rows * cell);
  }
  for (let r = 0; r <= motif.rows; r++) {
    ctx.moveTo(0, r * cell + 0.5);
    ctx.lineTo(motif.cols * cell, r * cell + 0.5);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}
