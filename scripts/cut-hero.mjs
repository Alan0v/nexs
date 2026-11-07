// Cuts the hero's pieces out of their studio photos, so they can hang on the thread with nothing
// around them. Run it again whenever a photo in the list changes: node scripts/cut-hero.mjs
//
// A studio backdrop is pale and nearly colourless, so a pixel counts as backdrop by its colour, not
// by where it sits. That lets the gaps in a tote's handles and stitches go clear as well.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// sharp comes with Next, so it is reached through Next rather than added as a dependency.
const fromWeb = createRequire(join(root, 'apps/web/package.json'));
const require = createRequire(fromWeb.resolve('next/package.json'));
const sharp = require('sharp');

/**
 * The pieces the home cover can show. `lit` is how pale a pixel must be to count as backdrop: lower
 * it for dark pieces with a sheen. A pale piece on a pale backdrop has no colour to tell them apart,
 * so `texture` finds it by its stitches instead: the backdrop is smooth, the yarn never is.
 */
const PIECES = [
  { id: 'loop-cardigan', yarn: 'coal', lit: 62 },
  { id: 'shell-top', yarn: 'gold', lit: 62 },
  { id: 'picot-vest', yarn: 'snow', lit: 62, texture: true },
  // Its floor shadow is the colour of its lining, so the floor is cut away by shape instead.
  { id: 'granny-tote', yarn: 'gold', lit: 48, floor: true },
  { id: 'bobble-cardigan', yarn: 'rose', lit: 62 },
  { id: 'granny-tote', yarn: 'midnight', lit: 62 },
  { id: 'mesh-bag', yarn: 'coal', lit: 62 },
];

/** Each cut-out's width over height, which the cover needs before the picture loads. */
const MANIFEST = join(root, 'apps/web/lib/shop/hero-cutouts.json');
/** How much a backdrop pixel's neighbourhood may vary, in lightness, before it counts as yarn. */
const SMOOTH = 2.2;
const TEXTURE_RADIUS = 3;

const OUT_HEIGHT = 1200;
/** A lighter file for phones, which show the piece about 500px tall. */
const SMALL_HEIGHT = 760;
/** Small islands left by the threshold, as a share of the piece, are dropped or filled. */
const SPECK = 0.0004;
const EDGE_BLUR = 0.8;

const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const cube = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

function lab(r, g, b) {
  const [lr, lg, lb] = [linear(r / 255), linear(g / 255), linear(b / 255)];
  const x = cube((0.4124 * lr + 0.3576 * lg + 0.1805 * lb) / 0.95047);
  const y = cube(0.2126 * lr + 0.7152 * lg + 0.0722 * lb);
  const z = cube((0.0193 * lr + 0.1192 * lg + 0.9505 * lb) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** The backdrop's colour, taken from the median of the photo's outer edge. */
function backdrop(data, width, height, channels) {
  const samples = [];
  for (let x = 0; x < width; x += 7) for (const y of [4, height - 5]) samples.push(lab(...data.subarray((y * width + x) * channels, (y * width + x) * channels + 3)));
  for (let y = 0; y < height; y += 7) for (const x of [4, width - 5]) samples.push(lab(...data.subarray((y * width + x) * channels, (y * width + x) * channels + 3)));
  const middle = (i) => samples.map((s) => s[i]).sort((a, b) => a - b)[samples.length >> 1];
  return [middle(1), middle(2)];
}

/** Marks each pixel with its region's number and returns the size of every region. */
function regions(mask, width, height) {
  const label = new Int32Array(mask.length).fill(-1);
  const sizes = [];
  const stack = [];
  for (let start = 0; start < mask.length; start++) {
    if (label[start] !== -1) continue;
    const id = sizes.length;
    const value = mask[start];
    let size = 0;
    stack.push(start);
    label[start] = id;
    while (stack.length) {
      const at = stack.pop();
      size++;
      const x = at % width;
      for (const next of [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width]) {
        if (next >= 0 && next < mask.length && label[next] === -1 && mask[next] === value) {
          label[next] = id;
          stack.push(next);
        }
      }
    }
    sizes.push({ value, size });
  }
  return { label, sizes };
}

/** Spread of lightness around each pixel, from summed tables, so it costs the same at any radius. */
function roughness(light, width, height, radius) {
  const sum = new Float64Array((width + 1) * (height + 1));
  const squares = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = light[y * width + x];
      const at = (y + 1) * (width + 1) + x + 1;
      sum[at] = v + sum[at - 1] + sum[at - width - 1] - sum[at - width - 2];
      squares[at] = v * v + squares[at - 1] + squares[at - width - 1] - squares[at - width - 2];
    }
  }
  const out = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius);
      const y0 = Math.max(0, y - radius);
      const x1 = Math.min(width, x + radius + 1);
      const y1 = Math.min(height, y + radius + 1);
      const box = (t) => t[y1 * (width + 1) + x1] - t[y0 * (width + 1) + x1] - t[y1 * (width + 1) + x0] + t[y0 * (width + 1) + x0];
      const n = (x1 - x0) * (y1 - y0);
      const mean = box(sum) / n;
      out[y * width + x] = Math.sqrt(Math.max(0, box(squares) / n - mean * mean));
    }
  }
  return out;
}

/** Backdrop is whatever smooth, backdrop-coloured ground can be reached from the photo's edge. */
function smoothGround(data, width, height, channels, bgA, bgB) {
  const light = new Float32Array(width * height);
  const colour = new Float32Array(width * height);
  for (let i = 0; i < light.length; i++) {
    const [l, a, b] = lab(data[i * channels], data[i * channels + 1], data[i * channels + 2]);
    light[i] = l;
    colour[i] = Math.hypot(a - bgA, b - bgB);
  }
  const rough = roughness(light, width, height, TEXTURE_RADIUS);
  const ground = new Uint8Array(width * height);
  const stack = [];
  const open = (i) => rough[i] < SMOOTH && colour[i] < 9;
  for (let x = 0; x < width; x++) stack.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) stack.push(y * width, y * width + width - 1);
  while (stack.length) {
    const i = stack.pop();
    if (ground[i] || !open(i)) continue;
    ground[i] = 1;
    const x = i % width;
    if (x > 0) stack.push(i - 1);
    if (x < width - 1) stack.push(i + 1);
    if (i >= width) stack.push(i - width);
    if (i < width * (height - 1)) stack.push(i + width);
  }
  return ground;
}

/**
 * A piece standing on a floor can carry a scrap of the floor at its foot. Below the point where the
 * piece is widest, it can only get narrower, so anything wider than that row is floor.
 */
function clearFloor(mask, width, height, tinted) {
  let top = height;
  let bottom = 0;
  for (let i = 0; i < mask.length; i++) if (mask[i]) {
    top = Math.min(top, Math.floor(i / width));
    bottom = Math.max(bottom, Math.floor(i / width));
  }
  const span = (y) => {
    let left = width;
    let right = -1;
    for (let x = 0; x < width; x++) if (mask[y * width + x]) {
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
    return [left, right];
  };
  const [left, right] = span(Math.round(top + (bottom - top) * 0.75));
  for (let y = Math.round(top + (bottom - top) * 0.75); y <= bottom; y++) {
    for (let x = 0; x < width; x++) if (x < left - 4 || x > right + 4) mask[y * width + x] = 0;
  }
  // At the very foot the floor's glow touches the piece, so each row there ends where the yarn ends.
  // Gaps between stitches inside that span stay as they are, showing the lining like the rows above.
  for (let y = Math.round(bottom - (bottom - top) * 0.12); y <= bottom; y++) {
    let first = -1;
    let last = -1;
    for (let x = 0; x < width; x++) if (tinted[y * width + x]) {
      if (first < 0) first = x;
      last = x;
    }
    for (let x = 0; x < width; x++) if (x < first || x > last) mask[y * width + x] = 0;
  }
}

const ratios = {};

async function cut({ id, yarn, lit, tint = 7, holes = SPECK, texture = false, floor = false }) {
  const source = join(root, `apps/web/public/photos/${id}/${yarn}-front.webp`);
  const { data, info } = await sharp(source).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const [bgA, bgB] = backdrop(data, width, height, channels);
  const soft = new Float32Array(width * height);
  /** Pixels with the yarn's full colour, not the faint warmth the floor picks up beside it. */
  const tinted = new Uint8Array(width * height);
  const ground = texture ? smoothGround(data, width, height, channels, bgA, bgB) : null;
  for (let i = 0; ground === null && i < soft.length; i++) {
    const [l, a, b] = lab(data[i * channels], data[i * channels + 1], data[i * channels + 2]);
    const colour = Math.hypot(a - bgA, b - bgB);
    // A shadow on the backdrop darkens it without tinting it, so only a real colour or real dark counts.
    soft[i] = Math.min(1, Math.max(0, (colour - tint) / 7, (lit - l) / 10));
    tinted[i] = colour > tint + 16 ? 1 : 0;
  }
  if (ground) for (let i = 0; i < soft.length; i++) soft[i] = ground[i] ? 0 : 1;

  let mask = Uint8Array.from(soft, (v) => (v > 0.5 ? 1 : 0));
  let { label, sizes } = regions(mask, width, height);
  const biggest = sizes.reduce((best, r, i) => (r.value === 1 && r.size > (sizes[best]?.value === 1 ? sizes[best].size : 0) ? i : best), 0);
  const speck = sizes[biggest].size * holes;
  // Islands go first: a hole in an island that is about to go must not be filled as a pinhole.
  mask = mask.map((value, i) => (value === 1 && label[i] === biggest ? 1 : 0));
  ({ label, sizes } = regions(mask, width, height));
  mask = mask.map((value, i) => (value === 0 && sizes[label[i]].size < speck ? 1 : value));
  if (floor) clearFloor(mask, width, height, tinted);

  const alpha = Buffer.alloc(width * height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = mask[i] ? Math.round(255 * Math.max(soft[i], 0.5)) : 0;
  const edge = await sharp(alpha, { raw: { width, height, channels: 1 } }).blur(EDGE_BLUR).extractChannel(0).raw().toBuffer();
  // Pulls the edge in by a hair, so no rim of backdrop survives around the yarn.
  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    rgba[i * 4] = data[i * channels];
    rgba[i * 4 + 1] = data[i * channels + 1];
    rgba[i * 4 + 2] = data[i * channels + 2];
    rgba[i * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, (edge[i] / 255 - 0.45) / 0.45)));
  }

  const dir = join(root, 'apps/web/public/photos/hero');
  mkdirSync(dir, { recursive: true });
  const out = join(dir, `${id}-${yarn}.webp`);
  const trimmed = await sharp(rgba, { raw: { width, height, channels: 4 } }).trim({ threshold: 1, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const done = await sharp(trimmed).resize({ height: OUT_HEIGHT, withoutEnlargement: true }).webp({ quality: 93, alphaQuality: 100, smartSubsample: true, effort: 6 }).toFile(out);
  await sharp(trimmed).resize({ height: SMALL_HEIGHT }).webp({ quality: 90, alphaQuality: 95, smartSubsample: true, effort: 6 }).toFile(out.replace('.webp', '-small.webp'));
  ratios[`${id}/${yarn}`] = Number((done.width / done.height).toFixed(4));
  console.log(`${id}-${yarn}: ${done.width}x${done.height}, ${(done.size / 1024).toFixed(0)} KB`);
}

for (const piece of PIECES) await cut(piece);
writeFileSync(MANIFEST, JSON.stringify(ratios, null, 2) + '\n');
