import type { Product, Yarn } from '@nexs/core';
import { isDark } from './color';

/** Tiles are brand illustrations, so they use brand colours rather than yarn colours. Anything not listed is derived from its first piece. */
const TILES: Record<string, { bg: string; fg: string }> = {
  cardigans: { bg: '#f43f5e', fg: '#f3f4f6' },
  tops: { bg: '#f59e0b', fg: '#1c1c1c' },
  vests: { bg: '#1c1c1c', fg: '#f3f4f6' },
  bags: { bg: '#4f46e5', fg: '#f59e0b' },
  hats: { bg: '#fb7185', fg: '#1c1c1c' },
};

type Tile = { bg: string; fg: string; shape?: NonNullable<Product['data']['placeholderArt']>['shape']; motif?: string };

export function tileFor(slug: string, pieces: Product[], yarnById: ReadonlyMap<string, Yarn>): Tile | null {
  const art = pieces.find((p) => p.data.placeholderArt)?.data.placeholderArt;
  const listed = TILES[slug];
  const bg = listed?.bg ?? yarnById.get(pieces[0]?.data.colorways[0]?.yarnId ?? '')?.hex;
  if (!bg) return null;
  const fg = listed?.fg ?? (isDark(bg) ? '#f3f4f6' : '#1c1c1c');
  return { bg, fg, shape: art?.shape, motif: art?.motif };
}
