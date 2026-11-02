function channel(v: number) {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of a #rrggbb colour. */
export function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export const isDark = (hex: string) => luminance(hex) < 0.3;

/** Stitch and outline colour that reads on a yarn of this colour. */
export const inkFor = (hex: string) => (isDark(hex) ? 'var(--color-snow)' : 'var(--color-coal)');

export const tint = (hex: string, percent: number) => `color-mix(in oklab, ${hex} ${percent}%, var(--color-snow))`;
