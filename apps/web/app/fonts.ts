// All font families live in this single file. Fonts are exposed ONLY as CSS variables;
// globals.css decides which one is used where (per locale, not per script).
import { Bricolage_Grotesque, Hanken_Grotesk, IBM_Plex_Mono, Tajawal, Vazirmatn } from 'next/font/google';

/** Headings (Latin). */
const display = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  axes: ['opsz'],
  variable: '--font-display',
  display: 'swap',
});

/** Running text (Latin, incl. Turkish and Kurmanji letters). */
const body = Hanken_Grotesk({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-body',
  display: 'swap',
});

/** Measurements, stitch counts, order numbers. */
const mono = IBM_Plex_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
  preload: false,
});

/** Arabic. Tajawal has no Sorani letters (ڕ ڵ ۆ ێ ە), so it is used for `ar` only. */
const arabic = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-arabic',
  display: 'swap',
  preload: false,
});

/** Sorani (Central Kurdish). Closest geometric match to Tajawal with every Kurdish letter. */
const sorani = Vazirmatn({
  subsets: ['arabic', 'latin'],
  variable: '--font-sorani',
  display: 'swap',
  preload: false,
});

/** Class names to put on <html>: they only declare the CSS variables. */
export const fontVariables = [display, body, mono, arabic, sorani].map((f) => f.variable).join(' ');
