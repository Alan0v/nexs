import type { Product, Yarn } from '@nexs/core';
import { isDark } from './color';

/** Tile and garment yarn per category slug. Anything not listed is derived from its first piece. */
const TILE_YARNS: Record<string, { bg: string; fg: string }> = {
  cardigans: { bg: 'rose', fg: 'snow' },
  tops: { bg: 'gold', fg: 'coal' },
  vests: { bg: 'coal', fg: 'snow' },
  bags: { bg: 'midnight', fg: 'gold' },
  hats: { bg: 'rose-light', fg: 'coal' },
};

type Tile = { bg: string; fg: string; shape?: NonNullable<Product['data']['placeholderArt']>['shape']; motif?: string };

export function tileFor(slug: string, pieces: Product[], yarnById: ReadonlyMap<string, Yarn>): Tile | null {
  const art = pieces.find((p) => p.data.placeholderArt)?.data.placeholderArt;
  const listed = TILE_YARNS[slug];
  const bg = yarnById.get(listed?.bg ?? pieces[0]?.data.colorways[0]?.yarnId ?? '')?.hex;
  if (!bg) return null;
  const fg = yarnById.get(listed?.fg ?? (isDark(bg) ? 'snow' : 'coal'))?.hex ?? bg;
  return { bg, fg, shape: art?.shape, motif: art?.motif };
}
