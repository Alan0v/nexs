import { panelToSvg, type PanelId, type StitchDesign } from '@nexs/stitch';
import type { Yarn } from '@nexs/core';

/** Yarn id to #rrggbb, the shape the SVG renderer wants. */
export const coloursOf = (yarns: readonly Yarn[]): Record<string, string> => Object.fromEntries(yarns.map((y) => [y.id, y.hex]));

/**
 * One panel in colour as an image address. It goes in an `<img>`, never into the page as markup:
 * an image cannot run scripts, whatever the SVG contains.
 */
export function panelImageSrc(design: StitchDesign, panelId: PanelId, colours: Record<string, string>, cell = 6): string {
  // Rows are separate rectangles; crisp edges keep a scaled-down picture from showing seams between them.
  const svg = panelToSvg(design, panelId, { colours, mode: 'colour', cell }).replace('<svg ', '<svg shape-rendering="crispEdges" ');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
