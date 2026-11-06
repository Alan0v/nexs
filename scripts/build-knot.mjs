// Builds the Nexs knot from circles, so its three strands are exact rotations of one another.
// Usage: node scripts/build-knot.mjs [lobeDistance lobeRadius foilDistance]
// Writes the logo paths, the master SVGs and the construction drawing.
import { writeFileSync } from 'node:fs';

const [LOBE_DISTANCE, LOBE_RADIUS, FOIL_DISTANCE] = process.argv.slice(2, 5).map(Number).length === 3 ? process.argv.slice(2, 5).map(Number) : [50, 43, 72];
const WEIGHTS = { text: { width: 21, gap: 5.5 }, display: { width: 13, gap: 5 } };
const BOX = 256;
// Lobes point down and to the upper corners, so the mark's box is centred by lifting it a quarter of the lobe distance.
const CENTRE = { x: 128, y: 128 - LOBE_DISTANCE / 4 };
const fmt = (n) => +n.toFixed(2);

const polar = (deg, r) => ({ x: CENTRE.x + r * Math.cos((deg * Math.PI) / 180), y: CENTRE.y + r * Math.sin((deg * Math.PI) / 180) });
const LOBE_ANGLE = [90, 210, 330];
const lobes = LOBE_ANGLE.map((a) => ({ ...polar(a, LOBE_DISTANCE), r: LOBE_RADIUS }));
const foilRadius = LOBE_RADIUS + Math.sqrt(LOBE_DISTANCE ** 2 + FOIL_DISTANCE ** 2 - LOBE_DISTANCE * FOIL_DISTANCE);
const foils = LOBE_ANGLE.map((a) => ({ ...polar(a + 180, FOIL_DISTANCE), r: foilRadius }));

const angleOf = (c, p) => Math.atan2(p.y - c.y, p.x - c.x);
const on = (c, t) => ({ x: c.x + c.r * Math.cos(t), y: c.y + c.r * Math.sin(t) });
const cw = (from, to) => ((to - from) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
const tangent = (foil, lobe) => {
  const d = Math.hypot(lobe.x - foil.x, lobe.y - foil.y);
  return { x: foil.x + ((lobe.x - foil.x) / d) * foil.r, y: foil.y + ((lobe.y - foil.y) / d) * foil.r };
};

// Clockwise on screen, foil k leaves lobe k+1 or k+2 and sweeps the short way, past the far side of
// the centre, to the other one. Whichever order gives the long sweep is the knot.
const legs = [0, 1, 2].map((k) => {
  const foil = foils[k];
  const a = tangent(foil, lobes[(k + 1) % 3]);
  const b = tangent(foil, lobes[(k + 2) % 3]);
  const forward = cw(angleOf(foil, a), angleOf(foil, b)) < Math.PI;
  const [outOf, into] = forward ? [a, b] : [b, a];
  const [fromLobe, toLobe] = forward ? [(k + 1) % 3, (k + 2) % 3] : [(k + 2) % 3, (k + 1) % 3];
  return { k, foil, from: angleOf(foil, outOf), to: angleOf(foil, into), into, outOf, fromLobe, toLobe };
});
const span = cw(legs[0].from, legs[0].to);

/** Where a leg's arc crosses the other two foils, in order along the leg. */
function crossings(leg) {
  const hits = [];
  const steps = 4000;
  for (const other of foils) {
    if (other === leg.foil) continue;
    const side = (s) => Math.hypot(on(leg.foil, leg.from + s).x - other.x, on(leg.foil, leg.from + s).y - other.y) - other.r;
    for (let i = 0; i < steps; i++) {
      const [s0, s1] = [(span * i) / steps, (span * (i + 1)) / steps];
      if (side(s0) * side(s1) <= 0) hits.push({ s: (s0 + s1) / 2, other });
    }
  }
  return hits.sort((p, q) => p.s - q.s);
}

/** One strand: from just past an under-crossing, round a lobe, over a crossing, to just before the next under-crossing. */
function strandFor({ width, gap }) {
  const reach = width + gap;
  const leg = legs[0];
  const next = legs.find((l) => l.fromLobe === leg.toLobe);
  const lobe = lobes[leg.toLobe];
  const [, under] = crossings(leg);
  if (!under) throw new Error('This geometry has no crossings');
  const clear = (l, s, other) => Math.abs(Math.hypot(on(l.foil, l.from + s).x - other.x, on(l.foil, l.from + s).y - other.y) - other.r);
  let startS = under.s;
  while (clear(leg, startS, under.other) < reach) startS += 0.0005;
  const [, nextUnder] = crossings(next);
  let endS = nextUnder.s;
  while (clear(next, endS, nextUnder.other) < reach) endS -= 0.0005;

  const start = on(leg.foil, leg.from + startS);
  const end = on(next.foil, next.from + endS);
  const a1 = span - startS;
  const a2 = cw(angleOf(lobe, leg.into), angleOf(lobe, next.outOf));
  const large = (a) => (a > Math.PI ? 1 : 0);
  const r = fmt(foilRadius);
  const d = `M${fmt(start.x)} ${fmt(start.y)}A${r} ${r} 0 ${large(a1)} 1 ${fmt(leg.into.x)} ${fmt(leg.into.y)}A${LOBE_RADIUS} ${LOBE_RADIUS} 0 ${large(a2)} 1 ${fmt(next.outOf.x)} ${fmt(next.outOf.y)}A${r} ${r} 0 ${large(endS)} 1 ${fmt(end.x)} ${fmt(end.y)}`;
  const samples = [];
  const push = (c, from, sweep, n) => {
    for (let i = 0; i <= n; i++) samples.push(on(c, from + (sweep * i) / n));
  };
  push(leg.foil, leg.from + startS, a1, 40);
  push(lobe, angleOf(lobe, leg.into), a2, 50);
  push(next.foil, next.from, endS, 30);
  const arcs = [
    { c: leg.foil, from: leg.from + startS, sweep: a1 },
    { c: lobe, from: angleOf(lobe, leg.into), sweep: a2 },
    { c: next.foil, from: next.from, sweep: endS },
  ];
  return { d, samples, arcs, length: a1 * foilRadius + a2 * LOBE_RADIUS + endS * foilRadius };
}

/** A strand as a closed filled shape. The arcs turn one way, so each edge is the same arc at r + half and r - half. */
function outlineOf(arcs, half) {
  const at = (a, t, side) => ({ x: a.c.x + (a.c.r + side) * Math.cos(t), y: a.c.y + (a.c.r + side) * Math.sin(t) });
  const xy = (p) => `${fmt(p.x)} ${fmt(p.y)}`;
  const large = (s) => (s > Math.PI ? 1 : 0);
  const [first, last] = [arcs[0], arcs.at(-1)];
  let d = `M${xy(at(first, first.from, half))}`;
  for (const a of arcs) d += `A${fmt(a.c.r + half)} ${fmt(a.c.r + half)} 0 ${large(a.sweep)} 1 ${xy(at(a, a.from + a.sweep, half))}`;
  d += `A${half} ${half} 0 0 1 ${xy(at(last, last.from + last.sweep, -half))}`;
  for (const a of [...arcs].reverse()) d += `A${fmt(a.c.r - half)} ${fmt(a.c.r - half)} 0 ${large(a.sweep)} 0 ${xy(at(a, a.from, -half))}`;
  return `${d}A${half} ${half} 0 0 1 ${xy(at(first, first.from, half))}`;
}

const turn = (p, deg) => {
  const t = (deg * Math.PI) / 180;
  const [dx, dy] = [p.x - CENTRE.x, p.y - CENTRE.y];
  return { x: CENTRE.x + dx * Math.cos(t) - dy * Math.sin(t), y: CENTRE.y + dx * Math.sin(t) + dy * Math.cos(t) };
};
const turnPath = (d, deg) =>
  d.replace(/([MA])([^MA]+)/g, (_, cmd, body) => {
    const n = body.trim().split(/ +/).map(Number);
    if (cmd === 'M') {
      const p = turn({ x: n[0], y: n[1] }, deg);
      return `M${fmt(p.x)} ${fmt(p.y)}`;
    }
    const p = turn({ x: n[5], y: n[6] }, deg);
    return `A${n[0]} ${n[1]} 0 ${n[3]} ${n[4]} ${fmt(p.x)} ${fmt(p.y)}`;
  });

const master = (w) => {
  const s = strandFor(w);
  const shape = outlineOf(s.arcs, w.width / 2);
  return { width: w.width, gap: w.gap, length: fmt(s.length), paths: [0, 120, 240].map((deg) => turnPath(s.d, deg)), shapes: [0, 120, 240].map((deg) => `${turnPath(shape, deg)}Z`), samples: s.samples };
};
const text = master(WEIGHTS.text);
const display = master(WEIGHTS.display);
const polylines = [0, 120, 240].map((deg) => 'M' + text.samples.map((p) => turn(p, deg)).map((p) => `${fmt(p.x)} ${fmt(p.y)}`).join(' L'));
const points = legs.flatMap((l) => [l.into, l.outOf]).map((p) => ({ x: fmt(p.x), y: fmt(p.y) }));

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
writeFileSync(
  `${ROOT}apps/web/components/brand/knot-paths.ts`,
  `// Generated by scripts/build-knot.mjs. Do not edit by hand.
// Three identical strands, each 120 degrees from the next, built from six circles.
export const KNOT_VIEWBOX = '0 0 ${BOX} ${BOX}';
export const KNOT_CENTRE = ${JSON.stringify({ x: fmt(CENTRE.x), y: fmt(CENTRE.y) })};
export const KNOT_STROKE_WIDTH = ${text.width};
export const KNOT_PATHS = ${JSON.stringify(text.paths, null, 2)} as const;
export const KNOT_DISPLAY = ${JSON.stringify({ width: display.width, length: display.length, paths: display.paths }, null, 2)};
/** The text-weight strands as short straight segments, for code that samples the shape. */
export const KNOT_POLYLINES = ${JSON.stringify(polylines)};
/** The construction: the circles the strands lie on, and the points where those circles touch. */
export const KNOT_GUIDES = ${JSON.stringify({ lobes: lobes.map((c) => ({ x: fmt(c.x), y: fmt(c.y), r: c.r })), foils: foils.map((c) => ({ x: fmt(c.x), y: fmt(c.y), r: fmt(c.r) })), points }, null, 2)};
`,
);
const svg = (m) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BOX} ${BOX}" role="img"><title>Nexs knot</title><g fill="none" stroke="#1c1c1c" stroke-width="${m.width}" stroke-linecap="round">${m.paths.map((d) => `<path d="${d}"/>`).join('')}</g></svg>\n`;
writeFileSync(`${ROOT}nexs-trefoil-black/nexs-trefoil-black.svg`, svg(text));
writeFileSync(`${ROOT}nexs-trefoil-black/nexs-trefoil-display.svg`, svg(display));
// One file with everything: the construction with its measurements, the true outlines, and both finished weights.
const SCALE = 2.5;
const LEFT = 165;
const TOP = 275;
const X = (u) => fmt(LEFT + u * SCALE);
const Y = (u) => fmt(TOP + u * SCALE);
const SNOW = '#f3f4f6';
const COAL = '#1c1c1c';
const ROSE = '#fb7185';
const GOLD = '#f59e0b';
// Written for Figma and Illustrator: every label is plain text in a font they carry, placed from its left edge,
// because neither honours paint-order, and text-anchor is unreliable on import.
const FONT = 'IBM Plex Mono';
const CHAR = 0.6;
const label = (x, y, text, anchor = 'start', fill = SNOW, size = 15) => {
  const left = anchor === 'middle' ? fmt(x - (String(text).length * size * CHAR) / 2) : x;
  return `<text x="${left}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}">${text}</text>`;
};
/** A label on the drawing, on a coal plate so lines behind it do not cut through the words. */
const tag = (x, y, text, fill = SNOW, size = 15) => `<rect x="${fmt(x - 3)}" y="${fmt(y - size)}" width="${fmt(String(text).length * size * CHAR + 6)}" height="${fmt(size * 1.3)}" fill="${COAL}"/>${label(x, y, text, 'start', fill, size)}`;
const dimension = (from, to, text, dx, dy) => {
  const [mx, my] = [(from.x + to.x) / 2, (from.y + to.y) / 2];
  return `<line x1="${X(from.x)}" y1="${Y(from.y)}" x2="${X(to.x)}" y2="${Y(to.y)}" stroke="${ROSE}" stroke-width="1.2"/>${tag(fmt(X(mx) + dx), fmt(Y(my) + dy), text, ROSE)}`;
};
const lobeTop = lobes[1];
const foilTop = foils[0];
const radiusEnd = (c, deg) => ({ x: c.x + c.r * Math.cos((deg * Math.PI) / 180), y: c.y + c.r * Math.sin((deg * Math.PI) / 180) });
const arcPoint = (deg, r) => polar(deg, r);
const [angleFrom, angleTo] = [arcPoint(210, 24), arcPoint(330, 24)];
const specRows = [
  ['Canvas', `${BOX} x ${BOX}`],
  ['Centre O', `${fmt(CENTRE.x)}, ${fmt(CENTRE.y)}`],
  ['Rotation', '3 strands, 120 degrees apart'],
  ['Axes', '90, 210, 330 degrees'],
  ['Small circles', `3, radius ${LOBE_RADIUS}`],
  ['Distance O to small', `${LOBE_DISTANCE}`],
  ['Large circles', `3, radius ${fmt(foilRadius)}`],
  ['Distance O to large', `${FOIL_DISTANCE}`],
  ['Large radius rule', 'small r + distance between centres'],
  ['Text weight', `stroke ${text.width}, gap ${text.gap}, strand ${text.length}`],
  ['Display weight', `stroke ${display.width}, gap ${display.gap}, strand ${display.length}`],
  ['Use display above', '96 px'],
];
const solid = (m, x, y, size, fill) => `<g transform="translate(${x} ${y}) scale(${fmt(size / BOX)})" fill="${fill}">${m.shapes.map((d) => `<path d="${d}"/>`).join('')}</g>`;

// The rest of the sheet: every coordinate, the palette, clear space, sizes, type and misuse.
const PALETTE = [
  ['Coal', '#1c1c1c', 'Text, dark surfaces'],
  ['Snow', '#f3f4f6', 'Page, light surfaces'],
  ['Rose', '#f43f5e', 'Lead accent'],
  ['Light rose', '#fb7185', 'Accent on dark'],
  ['Gold', '#f59e0b', 'Support accent'],
  ['Light gold', '#fbbf24', 'Accent on dark'],
  ['Midnight', '#4f46e5', 'Occasional accent'],
  ['Light midnight', '#6366f1', 'Accent on dark'],
];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return ((hi + 0.05) / (lo + 0.05)).toFixed(1);
};
const heading = (y, title, note) => label(60, y, title, 'start', SNOW, 28) + (note ? label(60, y + 26, note, 'start', SNOW, 14) : '') + '<line x1="60" y1="' + (y + 40) + '" x2="1540" y2="' + (y + 40) + '" stroke="' + SNOW + '" stroke-opacity=".3" stroke-dasharray="6 5"/>';
const table = (x, y, title, rows, gapX = 96) => label(x, y, title, 'start', GOLD, 15) + rows.map((row, i) => row.map((cell, c) => label(x + c * gapX, y + 28 + i * 25, cell, 'start', SNOW, 14)).join('')).join('');

const outerX = LOBE_DISTANCE * Math.cos(Math.PI / 6) + LOBE_RADIUS;
const bounds = (m) => ({ x: fmt(CENTRE.x - outerX - m.width / 2), y: fmt(CENTRE.y - LOBE_DISTANCE / 2 - LOBE_RADIUS - m.width / 2), w: fmt(2 * outerX + m.width), h: fmt(1.5 * LOBE_DISTANCE + 2 * LOBE_RADIUS + m.width) });
const box = bounds(text);
const lobeSweep = cw(angleOf(lobes[legs[0].toLobe], legs[0].into), angleOf(lobes[legs[0].toLobe], legs.find((l) => l.fromLobe === legs[0].toLobe).outOf));
const circleRows = [...lobes.map((c, i) => ['S' + (i + 1), fmt(c.x), fmt(c.y), c.r]), ...foils.map((c, i) => ['L' + (i + 1), fmt(c.x), fmt(c.y), fmt(c.r)])];
const pointRows = points.map((p, i) => ['T' + (i + 1), p.x, p.y]);
const logoRows = [
  ['Text bounds', box.x + ', ' + box.y + ', ' + box.w + ' x ' + box.h],
  ['Display bounds', Object.values(bounds(display)).join(', ')],
  ['Box margin', box.x + ' left and right, ' + box.y + ' top'],
  ['Line ends', 'round, radius = half the stroke'],
  ['Small arc sweep', fmt((lobeSweep * 180) / Math.PI) + ' degrees'],
  ['Large arc sweep', fmt((span * 180) / Math.PI) + ' degrees'],
  ['Crossings', '3, each strand over then under'],
  ['Clear space', LOBE_RADIUS + ' units, the small circle radius'],
];
const swatches = PALETTE.map(([name, hex, role], i) => {
  const x = 60 + i * 186;
  return '<rect x="' + x + '" y="1420" width="170" height="110" rx="10" fill="' + hex + '" stroke="' + SNOW + '" stroke-opacity=".35"/>' + label(x, 1554, name, 'start', SNOW, 15) + label(x, 1578, hex.toUpperCase(), 'start', SNOW, 14) + label(x, 1600, 'RGB ' + rgb(hex).join(' '), 'start', SNOW, 13) + label(x, 1622, role, 'start', SNOW, 13);
}).join('');
const scale = 240 / BOX;
const clearX = 60;
const clearY = 1770;
const clearLogo = { x: clearX + LOBE_RADIUS * scale - box.x * scale, y: clearY + LOBE_RADIUS * scale - box.y * scale };
const clearW = (box.w + 2 * LOBE_RADIUS) * scale;
const clearH = (box.h + 2 * LOBE_RADIUS) * scale;
const clearSpace = '<rect x="' + clearX + '" y="' + clearY + '" width="' + fmt(clearW) + '" height="' + fmt(clearH) + '" fill="none" stroke="' + ROSE + '" stroke-dasharray="6 5"/><rect x="' + fmt(clearX + LOBE_RADIUS * scale) + '" y="' + fmt(clearY + LOBE_RADIUS * scale) + '" width="' + fmt(box.w * scale) + '" height="' + fmt(box.h * scale) + '" fill="none" stroke="' + GOLD + '"/>' + solid(text, fmt(clearLogo.x), fmt(clearLogo.y), 240, SNOW) + label(clearX, clearY - 10, 'Keep clear: ' + LOBE_RADIUS + ' units, 1/4.5 of the logo width', 'start', ROSE, 13);
const sizes = [96, 64, 48, 32, 24, 16];
let sizeX = 540;
const sizeRow = sizes.map((px) => {
  const out = '<rect x="' + sizeX + '" y="' + (1890 - px) + '" width="' + px + '" height="' + px + '" fill="' + SNOW + '"/>' + solid(px >= 96 ? display : text, sizeX, 1890 - px, px, COAL) + label(sizeX + px / 2, 1912, String(px), 'middle', SNOW, 13);
  sizeX += px + 26;
  return out;
}).join('');
const sizeRules = table(540, 1770 - 0, 'Minimum sizes', [], 0) + [
  'Screen: text weight from 16 px up to 95 px. Display weight from 96 px.',
  'Print: text weight from 6 mm. Display weight from 25 mm.',
  'Embroidery and crochet labels: text weight, 15 mm or larger.',
].map((line, i) => label(540, 1930 + i * 23 + 8, line, 'start', SNOW, 14)).join('');
const typeRows = [
  ['Wordmark', 'Bricolage Grotesque 650, all caps'],
  ['Headings', 'Bricolage Grotesque'],
  ['Body', 'Hanken Grotesk'],
  ['Labels', 'IBM Plex Mono'],
  ['Arabic', 'Tajawal'],
  ['Sorani', 'Vazirmatn'],
  ['Lockup', 'knot height 1.56 x type size'],
  ['Lockup gap', '0.52 x type size'],
  ['Wordmark tracking', '-0.015 em'],
];
const pairs = [
  ['Coal on snow', '#f3f4f6', '#1c1c1c'],
  ['Snow on coal', '#1c1c1c', '#f3f4f6'],
  ['Light rose on coal', '#1c1c1c', '#fb7185'],
  ['Coal on rose', '#f43f5e', '#1c1c1c'],
  ['Coal on gold', '#f59e0b', '#1c1c1c'],
  ['Snow on midnight', '#4f46e5', '#f3f4f6'],
];
const pairTiles = pairs.map(([name, bg, fg], i) => {
  const x = 60 + i * 249;
  return '<rect x="' + x + '" y="2110" width="233" height="170" rx="12" fill="' + bg + '" stroke="' + SNOW + '" stroke-opacity=".3"/>' + solid(text, x + 66, 2144, 100, fg) + label(x, 2304, name, 'start', SNOW, 14) + label(x, 2326, 'Contrast ' + contrast(bg, fg) + ':1', 'start', SNOW, 13);
}).join('');
const miniLogo = (transform, extra = '') => '<g transform="' + transform + ' scale(' + fmt(110 / BOX) + ')" fill="' + COAL + '" ' + extra + '>' + text.shapes.map((d) => '<path d="' + d + '"/>').join('') + '</g>';
const donts = [
  ['Do not stretch it', (x) => miniLogo('translate(' + (x + 40) + ' 2442) scale(1.3 .72)')],
  ['Do not rotate it', (x) => miniLogo('translate(' + (x + 116) + ' 2410) rotate(35)')],
  ['Do not mirror it', (x) => miniLogo('translate(' + (x + 172) + ' 2428) scale(-1 1)')],
  ['Do not recolour strands', (x) => solid(text, x + 62, 2428, 110, '#22c55e')],
  ['Do not add a shadow', (x) => miniLogo('translate(' + (x + 67) + ' 2434)', 'opacity=".3"') + miniLogo('translate(' + (x + 60) + ' 2428)')],
  ['Do not swap the weights', (x) => solid(display, x + 96, 2466, 40, COAL)],
];
const dontTiles = donts.map(([name, draw], i) => {
  const x = 60 + i * 249;
  return '<rect x="' + x + '" y="2410" width="233" height="150" rx="12" fill="' + SNOW + '"/>' + draw(x) + '<path d="M' + (x + 206) + ' 2424l14 14m0 -14l-14 14" stroke="#f43f5e" stroke-width="3"/>' + label(x, 2586, name, 'start', SNOW, 14);
}).join('');
const pointLabels = [...lobes.map((c, i) => [c, 'S' + (i + 1)]), ...foils.map((c, i) => [c, 'L' + (i + 1)])].map(([c, name]) => tag(fmt(X(c.x) + 8), fmt(Y(c.y) + 16), name, ROSE, 12)).join('') + points.map((p, i) => tag(fmt(X(p.x) + 8), fmt(Y(p.y) - 8), 'T' + (i + 1), GOLD, 12)).join('');
const guidelines =
  '<g id="point-labels">' + pointLabels + '</g>' +
  '<g id="guide-measurements">' + heading(1050, 'Measurements', 'All values are units on the 256 grid. S small circle, L large circle, T tangent point.') +
  table(60, 1125, 'Circles', [['', 'x', 'y', 'r'], ...circleRows]) +
  table(520, 1125, 'Tangent points', [['', 'x', 'y'], ...pointRows]) +
  table(860, 1125, 'Logo', logoRows, 190) + '</g>' +
  '<g id="guide-colour" transform="translate(0 60)">' + heading(1345, 'Colour') + swatches + '</g>' +
  '<g id="guide-space-size-type" transform="translate(0 90)">' + heading(1670, 'Clear space, size and type') + clearSpace + sizeRow + sizeRules + table(1130, 1770, 'Type and lockup', typeRows, 170) + '</g>' +
  '<g id="guide-colour-pairs" transform="translate(0 125)">' + heading(2045, 'Approved colour pairs', 'The logo is always one flat colour.') + pairTiles + '</g>' +
  '<g id="guide-misuse" transform="translate(0 145)">' + heading(2345, 'Do not') + dontTiles + '</g>';

writeFileSync(
  `${ROOT}nexs-trefoil-black/nexs-logo-geometry.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 2780">
<title>Nexş knot geometry</title>
<rect id="background" width="1600" height="2780" fill="${COAL}"/>
<g id="construction" transform="translate(${LEFT} ${TOP}) scale(${SCALE})">
<g id="logo-filled" fill="${SNOW}" fill-opacity=".14">${display.shapes.map((d) => `<path d="${d}"/>`).join('')}</g>
<g id="axes" fill="none" stroke="${SNOW}" stroke-opacity=".55" stroke-width=".4" stroke-dasharray="3 3">${LOBE_ANGLE.map((a) => {
    const p = polar(a, 150);
    const q = polar(a + 180, 150);
    return `<line x1="${fmt(p.x)}" y1="${fmt(p.y)}" x2="${fmt(q.x)}" y2="${fmt(q.y)}"/>`;
  }).join('')}</g>
<g id="small-circles" fill="none" stroke="${SNOW}" stroke-opacity=".7" stroke-width=".4">${lobes.map((c) => `<circle cx="${fmt(c.x)}" cy="${fmt(c.y)}" r="${c.r}"/>`).join('')}</g>
<g id="large-circles" fill="none" stroke="${SNOW}" stroke-opacity=".7" stroke-width=".4">${foils.map((c) => `<circle cx="${fmt(c.x)}" cy="${fmt(c.y)}" r="${fmt(c.r)}"/>`).join('')}</g>
<g id="logo-outline" fill="none" stroke="${SNOW}" stroke-width=".7">${display.shapes.map((d) => `<path d="${d}"/>`).join('')}</g>
<g id="strand-centre-lines" fill="none" stroke="${GOLD}" stroke-width=".5">${display.paths.map((d) => `<path d="${d}"/>`).join('')}</g>
<g id="centres" fill="${ROSE}">${[...lobes, ...foils].map((c) => `<circle cx="${fmt(c.x)}" cy="${fmt(c.y)}" r="1.5"/>`).join('')}<circle cx="${fmt(CENTRE.x)}" cy="${fmt(CENTRE.y)}" r="1.5"/></g>
<g id="tangent-points" fill="${COAL}" stroke="${GOLD}" stroke-width=".6">${points.map((p) => `<rect x="${fmt(p.x - 2)}" y="${fmt(p.y - 2)}" width="4" height="4"/>`).join('')}</g>
</g>
<g id="measurements">
${dimension(lobeTop, radiusEnd(lobeTop, 200), `r ${LOBE_RADIUS}`, -24, -12)}
${dimension(foilTop, radiusEnd(foilTop, 305), `r ${fmt(foilRadius)}`, 10, -12)}
${dimension(CENTRE, lobes[0], `${LOBE_DISTANCE}`, 10, 5)}
${dimension(CENTRE, foilTop, `${FOIL_DISTANCE}`, 10, 5)}
<path d="M${X(angleFrom.x)} ${Y(angleFrom.y)}A${24 * SCALE} ${24 * SCALE} 0 0 1 ${X(angleTo.x)} ${Y(angleTo.y)}" fill="none" stroke="${GOLD}" stroke-width="1.2"/>
${tag(X(CENTRE.x) + 16, Y(CENTRE.y - 15), '120°', GOLD)}
${tag(X(CENTRE.x) + 10, Y(CENTRE.y) - 10, 'O', ROSE)}
</g>
<g id="spec">
${label(960, 92, 'Nexş knot', 'start', SNOW, 34)}
${label(960, 122, 'Geometry, units on a 256 grid', 'start', SNOW, 15)}
${specRows.map(([k, v], i) => label(960, 172 + i * 27, k, 'start', SNOW, 14) + label(1170, 172 + i * 27, v, 'start', SNOW, 14)).join('\n')}
${label(960, 540, 'Colour key', 'start', SNOW, 14)}
<circle cx="1176" cy="535" r="5" fill="${ROSE}"/>${label(1190, 540, 'circle centres, dimensions', 'start', SNOW, 14)}
<rect x="1171" y="557" width="10" height="10" fill="${COAL}" stroke="${GOLD}"/>${label(1190, 567, 'tangent points, strand centre line', 'start', SNOW, 14)}
</g>
<g id="finished-logos">
${label(960, 632, 'Display weight', 'start', SNOW, 14)}
${label(1270, 632, 'Text weight', 'start', SNOW, 14)}
<rect x="960" y="650" width="290" height="290" fill="${SNOW}"/>
<rect x="1270" y="650" width="290" height="290" fill="${SNOW}"/>
<g id="logo-display">${solid(display, 985, 675, 240, COAL)}</g>
<g id="logo-text">${solid(text, 1295, 675, 240, COAL)}</g>
</g>
${guidelines}
</svg>
`,
);
console.log({ foilRadius: fmt(foilRadius), centreGap: fmt(foilRadius - FOIL_DISTANCE), reach: LOBE_DISTANCE + LOBE_RADIUS, sweep: fmt((span * 180) / Math.PI), text: text.length, display: display.length });
