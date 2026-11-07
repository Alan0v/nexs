// SAMPLE catalogue: placeholder products, prices and copy until the admin supplies real data.
// Prices are minor units: IQD has 0 decimals, TRY and USD have 2 (so 425000 TRY = 4,250.00).
import { Product, type Category, type ProductData, type Yarn } from '../domain';

export const seedCategories: Category[] = [
  { id: 'cardigans', slug: 'cardigans', rank: 1, name: { en: 'Cardigans', tr: 'Hırkalar', ar: 'الكارديغانات', ckb: 'کاردیگانەکان', kmr: 'Kardîgan' } },
  { id: 'tops', slug: 'tops', rank: 2, name: { en: 'Tops', tr: 'Bluzlar', ar: 'البلوزات', ckb: 'بلووزەکان', kmr: 'Bluz' } },
  { id: 'vests', slug: 'vests', rank: 3, name: { en: 'Vests', tr: 'Yelekler', ar: 'الصدريات', ckb: 'یەلەکەکان', kmr: 'Yelek' } },
  { id: 'bags', slug: 'bags', rank: 4, name: { en: 'Bags', tr: 'Çantalar', ar: 'الحقائب', ckb: 'جانتاکان', kmr: 'Çanta' } },
  { id: 'hats', slug: 'hats', rank: 5, name: { en: 'Hats', tr: 'Şapkalar', ar: 'القبعات', ckb: 'کڵاوەکان', kmr: 'Kum' } },
];

/** The real colour of each yarn, as it looks in the photos, so swatches match what arrives. */
export const seedYarns: Yarn[] = [
  { id: 'rose', hex: '#b4646c', name: { en: 'Rose' }, material: { en: 'Cotton' } },
  { id: 'rose-light', hex: '#e2b8b6', name: { en: 'Rose light' }, material: { en: 'Cotton' } },
  { id: 'gold', hex: '#c48a2a', name: { en: 'Gold' }, material: { en: 'Cotton' } },
  { id: 'midnight', hex: '#2b3150', name: { en: 'Midnight' }, material: { en: 'Cotton' } },
  { id: 'coal', hex: '#26252a', name: { en: 'Coal' }, material: { en: 'Merino' } },
  { id: 'snow', hex: '#efe9de', name: { en: 'Snow' }, material: { en: 'Merino' } },
];

type Seed = Pick<ProductData, 'id' | 'categoryId' | 'badges' | 'rank' | 'spotlight'> & {
  name: string;
  material: string;
  description: string;
  prices: { IQD: number; TRY: number; USD: number };
  yarns: string[];
  art: NonNullable<ProductData['placeholderArt']>;
};

const seeds: Seed[] = [
  { id: 'bobble-cardigan', categoryId: 'cardigans', rank: 1, name: 'Bobble Cardigan', material: 'Merino–cotton blend', description: 'A relaxed cardigan with rows of hand-made bobbles down the front.', prices: { IQD: 165000, TRY: 425000, USD: 12500 }, yarns: ['rose', 'snow', 'coal'], badges: ['new', 'made_to_order'], art: { shape: 'cardigan', motif: 'bobble' } },
  { id: 'shell-top', categoryId: 'tops', rank: 2, spotlight: { order: 2, colorwayId: 'gold' }, name: 'Shell Top', material: 'Cotton, cropped', description: 'A cropped top finished with a shell-stitch hem.', prices: { IQD: 92000, TRY: 240000, USD: 7000 }, yarns: ['gold', 'coal'], badges: ['made_to_order'], art: { shape: 'top', motif: 'shell' } },
  { id: 'picot-vest', categoryId: 'vests', rank: 3, spotlight: { order: 3, colorwayId: 'snow' }, name: 'Picot Vest', material: 'Cotton–linen', description: 'A V-neck vest edged with small picot loops.', prices: { IQD: 110000, TRY: 285000, USD: 8400 }, yarns: ['snow', 'rose'], badges: ['one_of_a_kind'], art: { shape: 'vest', motif: 'picot' } },
  { id: 'granny-tote', categoryId: 'bags', rank: 4, spotlight: { order: 4, colorwayId: 'gold' }, name: 'Granny Tote', material: 'Granny squares, lined', description: 'A lined tote built from six granny squares.', prices: { IQD: 74000, TRY: 190000, USD: 5600 }, yarns: ['midnight', 'gold'], badges: ['new'], art: { shape: 'tote', motif: 'granny' } },
  { id: 'chain-beanie', categoryId: 'hats', rank: 5, name: 'Chain Beanie', material: 'Soft acrylic–wool', description: 'A ribbed beanie with a pompom.', prices: { IQD: 48000, TRY: 125000, USD: 3700 }, yarns: ['rose-light', 'coal'], badges: ['made_to_order'], art: { shape: 'beanie', motif: 'pompom' } },
  { id: 'loop-cardigan', categoryId: 'cardigans', rank: 6, spotlight: { order: 1, colorwayId: 'coal' }, name: 'Loop Cardigan', material: 'Chunky merino', description: 'A chunky cardigan in an open loop stitch.', prices: { IQD: 158000, TRY: 410000, USD: 12000 }, yarns: ['coal', 'gold'], badges: ['made_to_order'], art: { shape: 'cardigan', motif: 'loop' } },
  { id: 'popcorn-top', categoryId: 'tops', rank: 7, name: 'Popcorn Top', material: 'Cotton, popcorn stitch', description: 'A fitted top covered in popcorn-stitch clusters.', prices: { IQD: 88000, TRY: 230000, USD: 6700 }, yarns: ['rose', 'gold'], badges: ['new'], art: { shape: 'top', motif: 'popcorn' } },
  { id: 'mesh-bag', categoryId: 'bags', rank: 8, name: 'Mesh Bag', material: 'Open mesh, cotton cord', description: 'An open-mesh market bag that folds flat.', prices: { IQD: 69000, TRY: 180000, USD: 5300 }, yarns: ['snow', 'coal'], badges: ['one_of_a_kind'], art: { shape: 'tote', motif: 'net' } },
];

/** The colourway each product's close-up and worn photos were taken in. */
const photographedIn: Record<string, string> = {
  'bobble-cardigan': 'rose',
  'shell-top': 'gold',
  'picot-vest': 'snow',
  'granny-tote': 'midnight',
  'chain-beanie': 'rose-light',
  'loop-cardigan': 'coal',
  'popcorn-top': 'rose',
  'mesh-bag': 'snow',
};

const oneSize = (s: Seed) => s.categoryId === 'bags' || s.categoryId === 'hats';

export const seedProducts: Product[] = seeds.map((s) =>
  Product.fromData({
    id: s.id,
    slug: s.id,
    categoryId: s.categoryId,
    name: { en: s.name },
    description: { en: s.description },
    material: { en: s.material },
    prices: s.prices,
    colorways: s.yarns.map((yarnId) => ({ id: yarnId, yarnId, image: `/photos/${s.id}/${yarnId}-front.webp` })),
    sizes: oneSize(s) ? ['OS'] : ['XS', 'S', 'M', 'L', 'XL'],
    customSizing: !oneSize(s),
    badges: s.badges,
    images: [
      { src: `/photos/${s.id}/detail.webp`, alt: { en: `${s.name}, stitch close-up` }, colorwayId: photographedIn[s.id] },
      { src: `/photos/${s.id}/worn.webp`, alt: { en: `${s.name} worn on a stand` }, colorwayId: photographedIn[s.id] },
    ],
    placeholderArt: s.art,
    ...(s.spotlight ? { spotlight: s.spotlight } : {}),
    status: 'active',
    rank: s.rank,
  } satisfies ProductData),
);
