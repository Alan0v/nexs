// Catalogue data: initial drop products, yarns, and categories.
// Prices are minor units: IQD has 0 decimals, TRY and USD have 2 (so 425000 TRY = 4,250.00).
import { Product, type Category, type LocalizedText, type ProductData, type Yarn } from '../domain';

export const seedCategories: Category[] = [
  { id: 'cardigans', slug: 'cardigans', rank: 1, name: { en: 'Cardigans', tr: 'Hırkalar', ar: 'الكارديغانات', ckb: 'کاردیگانەکان', kmr: 'Kardîgan' } },
  { id: 'tops', slug: 'tops', rank: 2, name: { en: 'Tops', tr: 'Bluzlar', ar: 'البلوزات', ckb: 'بلووزەکان', kmr: 'Bluz' } },
  { id: 'vests', slug: 'vests', rank: 3, name: { en: 'Vests', tr: 'Yelekler', ar: 'الصدريات', ckb: 'یەلەکەکان', kmr: 'Yelek' } },
  { id: 'bags', slug: 'bags', rank: 4, name: { en: 'Bags', tr: 'Çantalar', ar: 'الحقائب', ckb: 'جانتاکان', kmr: 'Çanta' } },
  { id: 'hats', slug: 'hats', rank: 5, name: { en: 'Hats', tr: 'Şapkalar', ar: 'القبعات', ckb: 'کڵاوەکان', kmr: 'Kum' } },
];

const COTTON: LocalizedText = {
  en: 'Cotton',
  tr: 'Pamuk',
  ar: 'قطن',
  ckb: 'لۆکە',
  kmr: 'Pembû',
};

const MERINO: LocalizedText = {
  en: 'Merino',
  tr: 'Merinos yünü',
  ar: 'صوف ميرينو',
  ckb: 'خوریی مێرینۆ',
  kmr: 'Hiriya merîno',
};

/** The real colour of each yarn, as it looks in the photos, so swatches match what arrives. */
export const seedYarns: Yarn[] = [
  {
    id: 'rose',
    hex: '#b4646c',
    name: { en: 'Rose', tr: 'Gül kurusu', ar: 'وردي داكن', ckb: 'گوڵی تۆخ', kmr: 'Gulsor' },
    material: COTTON,
  },
  {
    id: 'rose-light',
    hex: '#e2b8b6',
    name: { en: 'Rose light', tr: 'Açık gül', ar: 'وردي فاتح', ckb: 'گوڵی کاڵ', kmr: 'Gulsora vekirî' },
    material: COTTON,
  },
  {
    id: 'gold',
    hex: '#c48a2a',
    name: { en: 'Gold', tr: 'Altın', ar: 'ذهبي', ckb: 'ئاڵتوونی', kmr: 'Zêrîn' },
    material: COTTON,
  },
  {
    id: 'midnight',
    hex: '#2b3150',
    name: { en: 'Midnight', tr: 'Gece mavisi', ar: 'أزرق ليلي', ckb: 'شینی تاریک', kmr: 'Şînê şevê' },
    material: COTTON,
  },
  {
    id: 'coal',
    hex: '#26252a',
    name: { en: 'Coal', tr: 'Kömür siyahı', ar: 'فحمي', ckb: 'ڕەشی خەڵووز', kmr: 'Reşê komirê' },
    material: MERINO,
  },
  {
    id: 'snow',
    hex: '#efe9de',
    name: { en: 'Snow', tr: 'Kar beyazı', ar: 'أبيض ثلجي', ckb: 'سپیی بەفرین', kmr: 'Spîya berfê' },
    material: MERINO,
  },
];

const YARN_BY_ID = new Map(seedYarns.map((y) => [y.id, y]));

type Seed = Pick<ProductData, 'id' | 'categoryId' | 'badges' | 'rank' | 'spotlight'> & {
  name: LocalizedText;
  material: LocalizedText;
  description: LocalizedText;
  prices: { IQD: number; TRY: number; USD: number };
  yarns: string[];
  art: NonNullable<ProductData['placeholderArt']>;
};

const seeds: Seed[] = [
  {
    id: 'bobble-cardigan',
    categoryId: 'cardigans',
    rank: 1,
    name: {
      en: 'Bobble Cardigan',
      tr: 'Fıstık Örgü Hırka',
      ar: 'كارديغان غرزة البوبل',
      ckb: 'کاردیگانی گرێی بۆبڵ',
      kmr: 'Kardîgana Bobble',
    },
    material: {
      en: 'Merino–cotton blend',
      tr: 'Merinos–pamuk karışımı',
      ar: 'مزيج ميرينو وقطن',
      ckb: 'تێکەڵەی مێرینۆ و لۆکە',
      kmr: 'Tevliheviya merîno û pembû',
    },
    description: {
      en: 'Relaxed open-front cardigan crocheted by hand in a breathable merino–cotton blend, detailed with raised bobble columns and customisable stitch panels.',
      tr: 'Nefes alan merinos–pamuk karışımıyla elde örülmüş rahat önü açık hırka; ön yüzeyde kabartmalı fıstık ilmek sıraları ve özelleştirilebilir paneller sunar.',
      ar: 'كارديغان مريح مفتوح من الأمام محيك يدوياً من مزيج صوف الميرينو والقطن، مزين بصفوف غرز البوبل البارزة وقابل للتعديل غرزة بغرزة.',
      ckb: 'کاردیگانێکی ئاسوودەی پێش کراوە، بە دەست لە تێکەڵەی مێرینۆ و لۆکە چنراوە و بە ڕیزی گرێی بۆبڵی بەرچاو ڕازاوەتەوە.',
      kmr: 'Kardîgana pêşvekirî ya rehet, bi destan ji tevliheviya merîno û pembû hatiye çandin û bi rêzên girêkên bobble hatiye xemilandin.',
    },
    prices: { IQD: 165000, TRY: 425000, USD: 12500 },
    yarns: ['rose', 'snow', 'coal'],
    badges: ['new', 'made_to_order'],
    art: { shape: 'cardigan', motif: 'bobble' },
  },
  {
    id: 'shell-top',
    categoryId: 'tops',
    rank: 2,
    spotlight: { order: 2, colorwayId: 'gold' },
    name: {
      en: 'Shell Top',
      tr: 'Deniz Kabuğu Bluz',
      ar: 'بلوزة غرزة الصدف',
      ckb: 'بلووزی گوێچکەماسی',
      kmr: 'Bluza Şelê',
    },
    material: {
      en: 'Cotton, cropped',
      tr: 'Pamuk, kısa kesim',
      ar: 'قطن، قصة قصيرة',
      ckb: 'لۆکە، بڕینی کورت',
      kmr: 'Pembû, kurt',
    },
    description: {
      en: 'Cropped sleeveless crochet top shaped by hand in soft combed cotton, finished with scalloped shell-stitch edging along the hem and wide shoulder straps.',
      tr: 'Yumuşak penye pamuktan elde şekillendirilen kolsuz kısa bluz; etek ucunda yelpaze biçimli deniz kabuğu ilmek bordürü ve dengeli askılarla tamamlanır.',
      ar: 'بلوزة قصيرة بدون أكمام محيكة يدوياً من القطن الناعم، تتزين بحافة غرزة الصدف المتدرجة على الطرف السفلي مع حمالات كتف مريحة.',
      ckb: 'بلووزێکی کورتی بێ قۆڵ کە بە دەست لە لۆکەی نەرم چنراوە و لێوارەکەی بە نەخشی گرێی گوێچکەماسی تەواو کراوە.',
      kmr: 'Bluzeke kurt û bêqol a bi destan ji pembûyê nerm hatiye çandin, li kêlekê bi nexşa dirûna qalikê deryayê hatiye qedandin.',
    },
    prices: { IQD: 92000, TRY: 240000, USD: 7000 },
    yarns: ['gold', 'coal'],
    badges: ['made_to_order'],
    art: { shape: 'top', motif: 'shell' },
  },
  {
    id: 'picot-vest',
    categoryId: 'vests',
    rank: 3,
    spotlight: { order: 3, colorwayId: 'snow' },
    name: {
      en: 'Picot Vest',
      tr: 'Pikolu Yelek',
      ar: 'صدرية حافة البيكو',
      ckb: 'یەلەکی لێواری پیکۆ',
      kmr: 'Yeleka Pîkotê',
    },
    material: {
      en: 'Cotton–linen',
      tr: 'Pamuk–keten',
      ar: 'قطن وكتان',
      ckb: 'لۆکە و کەتان',
      kmr: 'Pembû û ketan',
    },
    description: {
      en: 'Structured V-neck crochet vest handmade in a crisp cotton–linen blend, bordered with delicate picot loops for clean everyday layering across seasons.',
      tr: 'Dökümlü pamuk–keten karışımından elde örülen V yakalı yelek; yaka ve kol oyuntularında zarif piko halkalarıyla dört mevsim katmanlı kullanıma uygundur.',
      ar: 'صدرية بفتحة رقبة على شكل V محيكة يدوياً من مزيج القطن والكتان المتين، محددة بحلقات بيكو دقيقة لتنسيق أنيق ومريح طوال الفصول.',
      ckb: 'یەلەکێکی یەخەی V کە بە دەست لە تێکەڵەی لۆکە و کەتان چنراوە و لێوارەکانی بە ئەڵقەی ناسکی پیکۆ ڕازێنراونەتەوە.',
      kmr: 'Yelekeke bi stûyê V ya bi destan ji tevliheviya pembû û ketanê hatiye çandin, bi xelekên pîkot ên nazik hatiye dorpêçkirin.',
    },
    prices: { IQD: 110000, TRY: 285000, USD: 8400 },
    yarns: ['snow', 'rose'],
    badges: ['one_of_a_kind'],
    art: { shape: 'vest', motif: 'picot' },
  },
  {
    id: 'granny-tote',
    categoryId: 'bags',
    rank: 4,
    spotlight: { order: 4, colorwayId: 'gold' },
    name: {
      en: 'Granny Tote',
      tr: 'Hanım Dilendi Çanta',
      ar: 'حقيبة المربعات المحبوكة',
      ckb: 'جانتای چوارگۆشەی گرانی',
      kmr: 'Çantaya Çargoşe',
    },
    material: {
      en: 'Granny squares, lined',
      tr: 'Motifli kareler, astarlı',
      ar: 'مربعات كروشيه مبطنة',
      ckb: 'چوارگۆشەی چنراو، ناوپۆشکراو',
      kmr: 'Çargoşeyên çandî, bi astar',
    },
    description: {
      en: 'Structured everyday tote built by hand from six interlocking granny-square motifs in dense cotton yarn with a full fabric lining and sturdy strap.',
      tr: 'Sıkı bükümlü pamuk iplikten altı motifli karenin elde birleştirilmesiyle üretilen, tam kumaş astarlı ve sağlam omuz askılı günlük el çantası.',
      ar: 'حقيبة يومية متينة مبنية يدوياً من ست وحدات مربعات كروشيه متداخلة بخيط قطني كثيف، مبطنة بالكامل بالقماش مع حزام كتف قوي.',
      ckb: 'جانتایەکی ڕۆژانەی پتەو کە بە دەست لە شەش چوارگۆشەی چنراوی لۆکەی چڕ دروست کراوە و ناوپۆشی تەواو و قایشی بەهێزی هەیە.',
      kmr: 'Çantayeke rojane ya zexm ku bi destan ji şeş çargoşeyên çandî yên pembûyê giran hatiye çêkirin, bi astar û bendê zexm.',
    },
    prices: { IQD: 74000, TRY: 190000, USD: 5600 },
    yarns: ['midnight', 'gold'],
    badges: ['new'],
    art: { shape: 'tote', motif: 'granny' },
  },
  {
    id: 'chain-beanie',
    categoryId: 'hats',
    rank: 5,
    name: {
      en: 'Chain Beanie',
      tr: 'Zincir Örgü Bere',
      ar: 'قبعة غرزة السلسلة',
      ckb: 'کڵاوی زنجیرەیی',
      kmr: 'Kumê Zincîrê',
    },
    material: {
      en: 'Soft acrylic–wool',
      tr: 'Yumuşak akrilik–yün',
      ar: 'مزيج صوف وأكريليك ناعم',
      ckb: 'ئەکریلیک و خوریی نەرم',
      kmr: 'Akrîlîk û hiriya nerm',
    },
    description: {
      en: 'Warm ribbed crochet beanie worked to shape in a soft acrylic–wool blend, finished with a dense folded cuff and matching handmade yarn pompom.',
      tr: 'Yumuşak akrilik–yün karışımı iplikle fitilli olarak elde örülen sıcak bere; katlanabilir kalın kenar bandı ve uyumlu el yapımı ponponla tamamlanır.',
      ar: 'قبعة دافئة محبوكة بنسيج مضلع من مزيج الصوف والأكريليك الناعم، مزودة بحافة مطوية سميكة وكرة صوف متناسقة مصنوعة يدوياً.',
      ckb: 'کڵاوێکی گەرمی ڕێکچنراو لە تێکەڵەی نەرمی ئەکریلیک و خوری، بە لێواری نوشتاوەی ئەستوور و پۆمپۆمی دەستکرد تەواو کراوە.',
      kmr: 'Kumekî germ ê xêzkirî ku ji tevliheviya nerm a akrîlîk û hiriyê hatiye çandin, bi qeraxek qatkirî û ponponeke destçêkirî.',
    },
    prices: { IQD: 48000, TRY: 125000, USD: 3700 },
    yarns: ['rose-light', 'coal'],
    badges: ['made_to_order'],
    art: { shape: 'beanie', motif: 'pompom' },
  },
  {
    id: 'loop-cardigan',
    categoryId: 'cardigans',
    rank: 6,
    spotlight: { order: 1, colorwayId: 'coal' },
    name: {
      en: 'Loop Cardigan',
      tr: 'İlmeği Açık Hırka',
      ar: 'كارديغان الحلقات المفتوحة',
      ckb: 'کاردیگانی ئەڵقەیی',
      kmr: 'Kardîgana Xelekî',
    },
    material: {
      en: 'Chunky merino',
      tr: 'Kalın merinos yünü',
      ar: 'صوف ميرينو سميك',
      ckb: 'خوریی مێرینۆی ئەستوور',
      kmr: 'Hiriya merîno ya stûr',
    },
    description: {
      en: 'Statement chunky-gauge cardigan handmade in pure merino wool using an airy open loop stitch that adds sculptural texture while remaining comfortable.',
      tr: 'Saf kalın merinos yününden açık ilmek tekniğiyle elde örülen hacimli hırka; hafif dokusunu korurken üç boyutlu özgün bir örgü yüzeyi oluşturur.',
      ar: 'كارديغان بارز محيك يدوياً من صوف الميرينو الخالص السميك بغرزة الحلقات المفتوحة التي تمنح ملمساً مجسماً مع خفة وراحة في الارتداء.',
      ckb: 'کاردیگانێکی ئەستووری دیار، بە دەست لە خوریی پەتیی مێرینۆ بە نەخشی ئەڵقەی کراوە چنراوە کە نەرم و هەواگۆڕکێکارە.',
      kmr: 'Kardîgana stûr a taybet ku bi destan ji hiriya merîno ya xwerû bi dirûna xelekên vekirî hatiye çandin û rehet e.',
    },
    prices: { IQD: 158000, TRY: 410000, USD: 12000 },
    yarns: ['coal', 'gold'],
    badges: ['made_to_order'],
    art: { shape: 'cardigan', motif: 'loop' },
  },
  {
    id: 'popcorn-top',
    categoryId: 'tops',
    rank: 7,
    name: {
      en: 'Popcorn Top',
      tr: 'Popcorn Örgü Bluz',
      ar: 'بلوزة غرزة البوبكورن',
      ckb: 'بلووزی گرێی پۆپکۆرن',
      kmr: 'Bluza Popcornê',
    },
    material: {
      en: 'Cotton, popcorn stitch',
      tr: 'Pamuk, popcorn ilmek',
      ar: 'قطن، غرزة البوبكورن',
      ckb: 'لۆکە، گرێی پۆپکۆرن',
      kmr: 'Pembû, dirûna popcornê',
    },
    description: {
      en: 'Fitted handmade crochet top crafted in breathable pure cotton, featuring tactile rows of raised popcorn-stitch clusters and ribbed trim at the hem.',
      tr: 'Nefes alan saf pamuktan elde örülen vücuda oturan bluz; dokulu kabartma popcorn ilmek kümeleri ve esnek lastik etek ucu bitişiyle üretilir.',
      ar: 'بلوزة متناسقة القصة محيكة يدوياً من القطن الخالص المسامي، تبرز فيها صفوف غرزة البوبكورن البارزة مع حافة مضلعة متقنة.',
      ckb: 'بلووزێکی دەستچنی ڕێک لە لۆکەی پەتیی هەناسەبەر، بە ڕیزی گرێی پۆپکۆرنی بەرچاو و لێواری ڕێک تەواو کراوە.',
      kmr: 'Bluzeke destçandî ya bi dirûna popcornê ji pembûyê xwerû, bi rêzên komên girêkên bilind û qeraxê xêzkirî.',
    },
    prices: { IQD: 88000, TRY: 230000, USD: 6700 },
    yarns: ['rose', 'gold'],
    badges: ['new'],
    art: { shape: 'top', motif: 'popcorn' },
  },
  {
    id: 'mesh-bag',
    categoryId: 'bags',
    rank: 8,
    name: {
      en: 'Mesh Bag',
      tr: 'File Pazar Çantası',
      ar: 'حقيبة شبكية محبوكة',
      ckb: 'جانتای تۆڕیی چنراو',
      kmr: 'Çantaya Torê',
    },
    material: {
      en: 'Open mesh, cotton cord',
      tr: 'Açık file, pamuk kordon',
      ar: 'نسيج شبكي، حبل قطني',
      ckb: 'تۆڕی کراوە، گوریسی لۆکە',
      kmr: 'Tora vekirî, benê pembû',
    },
    description: {
      en: 'Lightweight open-mesh market tote crocheted from durable twisted cotton cord, engineered to stretch comfortably and fold flat for everyday carry.',
      tr: 'Dayanıklı bükümlü pamuk kordon ipinden elde örülen hafif file çanta; günlük taşıma için kolayca esner ve kullanılmadığında düz katlanır.',
      ar: 'حقيبة تسوق شبكية خفيفة الوزن محيكة يدوياً من الحبل القطني المبروم المتين، تتمدد بمرونة وتنطوي بشكل مسطح لسهولة الحمل يومياً.',
      ckb: 'جانتایەکی تۆڕیی سووک کە بە دەست لە پەتی پتەوی لۆکە چنراوە، بە ئاسانی کشانی هەیە و بۆ هەڵگرتنی ڕۆژانە تەخت دەبێتەوە.',
      kmr: 'Çantayeke sivik a tora vekirî ku ji benê pembûyê zexm hatiye çandin, bi rehetî fireh dibe û ji bo hilgirtina rojane rast tê qatkirin.',
    },
    prices: { IQD: 69000, TRY: 180000, USD: 5300 },
    yarns: ['snow', 'coal'],
    badges: ['one_of_a_kind'],
    art: { shape: 'tote', motif: 'net' },
  },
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

function colorwayAlt(name: LocalizedText, yarnId: string): LocalizedText {
  const yarn = YARN_BY_ID.get(yarnId)?.name;
  return {
    en: `${name.en} in ${yarn?.en ?? yarnId}`,
    tr: `${yarn?.tr ?? yarnId} renginde ${name.tr}`,
    ar: `${name.ar ?? name.en} باللون ${yarn?.ar ?? yarnId}`,
    ckb: `${name.ckb ?? name.en} بە ڕەنگی ${yarn?.ckb ?? yarnId}`,
    kmr: `${name.kmr ?? name.en} bi rengê ${yarn?.kmr ?? yarnId}`,
  };
}

function detailAlt(name: LocalizedText): LocalizedText {
  return {
    en: `${name.en}, handmade stitch close-up`,
    tr: `${name.tr}, el örgüsü ilmek yakın çekim`,
    ar: `${name.ar ?? name.en}، لقطة مقربة للغرز اليدوية`,
    ckb: `${name.ckb ?? name.en}، دیمەنی نزیکی گرێی دەستچن`,
    kmr: `${name.kmr ?? name.en}, dîmenê nêzîk ê dirûna destan`,
  };
}

function wornAlt(name: LocalizedText): LocalizedText {
  return {
    en: `${name.en}, draped studio view`,
    tr: `${name.tr}, stüdyo görünümü`,
    ar: `${name.ar ?? name.en}، عرض الاستوديو`,
    ckb: `${name.ckb ?? name.en}، دیمەنی ستۆدیۆ`,
    kmr: `${name.kmr ?? name.en}, dîmenê stûdyoyê`,
  };
}

export const seedProducts: Product[] = seeds.map((s) =>
  Product.fromData({
    id: s.id,
    slug: s.id,
    categoryId: s.categoryId,
    name: s.name,
    description: s.description,
    material: s.material,
    prices: s.prices,
    colorways: s.yarns.map((yarnId) => ({
      id: yarnId,
      yarnId,
      image: `/photos/${s.id}/${yarnId}-front.webp`,
      alt: colorwayAlt(s.name, yarnId),
    })),
    sizes: oneSize(s) ? ['OS'] : ['XS', 'S', 'M', 'L', 'XL'],
    customSizing: !oneSize(s),
    badges: s.badges,
    images: [
      { src: `/photos/${s.id}/detail.webp`, alt: detailAlt(s.name), colorwayId: photographedIn[s.id] },
      { src: `/photos/${s.id}/worn.webp`, alt: wornAlt(s.name), colorwayId: photographedIn[s.id] },
    ],
    placeholderArt: s.art,
    ...(s.spotlight ? { spotlight: s.spotlight } : {}),
    status: 'active',
    rank: s.rank,
  } satisfies ProductData),
);
