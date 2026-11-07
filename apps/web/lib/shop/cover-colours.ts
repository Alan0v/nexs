/**
 * Chooses each cover's colour field from the brand palette: the colour that sets the piece's yarn
 * apart the most, never the same as the cover before it or the first one (the covers loop), and
 * a repeat only when it is clearly the best choice. The type on it is coal or snow, whichever
 * reads better. These are the palette values from globals.css, which CSS cannot hand to code.
 */
const PALETTE = {
  coal: '#1c1c1c',
  snow: '#f3f4f6',
  gold: '#f59e0b',
  rose: '#f43f5e',
  midnight: '#4f46e5',
} as const;

type Swatch = keyof typeof PALETTE;
export type CoverColours = { stage: string; ink: string };

const REPEAT_COST = 0.3;

function channel(hex: string, at: number) {
  const c = parseInt(hex.slice(at, at + 2), 16) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** OKLab, where distance matches how different two colours look. */
function oklab(hex: string) {
  const [r, g, b] = [channel(hex, 1), channel(hex, 3), channel(hex, 5)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

const distance = (a: string, b: string) => {
  const [p, q] = [oklab(a), oklab(b)];
  return Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!);
};

const luminance = (hex: string) => 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};

export function coverColours(yarnHexes: readonly string[]): CoverColours[] {
  const chosen: Swatch[] = [];
  yarnHexes.forEach((hex, i) => {
    const banned = new Set([chosen[i - 1], i === yarnHexes.length - 1 ? chosen[0] : undefined]);
    const best = (Object.keys(PALETTE) as Swatch[])
      .filter((swatch) => !banned.has(swatch))
      .map((swatch) => ({ swatch, score: distance(hex, PALETTE[swatch]) - (chosen.includes(swatch) ? REPEAT_COST : 0) }))
      .sort((a, b) => b.score - a.score)[0]!;
    chosen.push(best.swatch);
  });
  return chosen.map((swatch) => {
    const stage = PALETTE[swatch];
    return { stage, ink: contrast(stage, PALETTE.coal) >= contrast(stage, PALETTE.snow) ? PALETTE.coal : PALETTE.snow };
  });
}
