import { EMPTY, type StitchDesign } from './design';
import { STITCHES, STITCH_TYPES } from './stitches';
import type { PanelId } from './templates';

export type SvgOptions = {
  /** Yarn id to colour. Unknown yarns draw grey. */
  colours: Record<string, string>;
  /** `colour`: filled squares (what it looks like). `chart`: crochet symbols on the yarn colour (how to make it). */
  mode?: 'colour' | 'chart';
  /** Pixels per stitch. */
  cell?: number;
  /** Row numbers in the margin, at the side each row starts (row 1 right to left, as charts are read). */
  rowNumbers?: boolean;
};

const esc = (s: string) => s.replace(/[<>&"]/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[ch]!);

/**
 * One panel as a standalone SVG: for order records, emails to makers and previews of AI designs.
 * Runs of equal cells in a row are merged into one rect to keep the file small.
 */
export function panelToSvg(design: StitchDesign, panelId: PanelId, { colours, mode = 'colour', cell = 10, rowNumbers = false }: SvgOptions): string {
  const p = design.panel(panelId);
  const margin = rowNumbers ? cell * 2.4 : 0;
  const w = p.cols * cell + margin * 2;
  const h = p.rows * cell;
  const fill = (y: number) => esc(colours[design.palette[y]!] ?? '#9ca3af');
  const parts: string[] = [];

  for (let r = 0; r < p.rows; r++) {
    const top = (p.rows - 1 - r) * cell;
    let c = 0;
    while (c < p.cols) {
      const y = p.yarn[r * p.cols + c]!;
      let end = c + 1;
      while (end < p.cols && p.yarn[r * p.cols + end] === y) end++;
      if (y !== EMPTY) parts.push(`<rect x="${margin + c * cell}" y="${top}" width="${(end - c) * cell}" height="${cell}" fill="${fill(y)}"/>`);
      c = end;
    }
    if (mode === 'chart') {
      for (let col = 0; col < p.cols; col++) {
        const i = r * p.cols + col;
        if (p.yarn[i] === EMPTY) continue;
        const { d, fill: solid } = STITCHES[STITCH_TYPES[p.stitch[i]!]!].symbol;
        const cx = margin + (col + 0.5) * cell;
        const cy = top + cell / 2;
        parts.push(
          `<path d="${d}" transform="translate(${cx} ${cy}) scale(${cell})" fill="${solid ? '#1c1c1c' : 'none'}" stroke="#1c1c1c" stroke-width="${(1.2 / cell).toFixed(3)}" stroke-linecap="round" opacity=".75"/>`,
        );
      }
    }
    if (rowNumbers) {
      const n = r + 1;
      const startsRight = n % 2 === 1;
      const x = startsRight ? margin + p.cols * cell + cell * 0.4 : margin - cell * 0.4;
      parts.push(`<text x="${x}" y="${top + cell * 0.72}" font-size="${cell * 0.7}" font-family="monospace" fill="#6b7280" text-anchor="${startsRight ? 'start' : 'end'}">${n}</text>`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(`${design.templateId} ${panelId}`)}">${parts.join('')}</svg>`;
}
