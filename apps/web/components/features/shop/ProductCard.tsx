'use client';

import Image from 'next/image';
import { useRef, useState, type UIEvent } from 'react';
import { useTranslations } from 'next-intl';
import type { Product, ProductBadge } from '@nexs/core';
import { HeartIcon, PlusIcon } from '@/components/ui/icons';
import { IconButton } from '@/components/ui/IconButton';
import { useAddToBag } from '@/components/features/cart/use-add-to-bag';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { gsap } from '@/lib/motion/gsap';
import { motionAllowed } from '@/lib/motion/use-motion';
import { tint } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useUiStore } from '@/lib/stores/ui-store';
import { useWishStore } from '@/lib/stores/wish-store';
import { photoLoader, ProductArt } from './ProductArt';
import { ProductBadges } from './ProductBadges';
import { useShop } from './ShopProvider';
import { useSizeLabel } from './use-size-label';

/** Every piece is made to order, so on a card only what sets a piece apart earns space on its photo. */
const CARD_BADGES: readonly ProductBadge[] = ['one_of_a_kind', 'new'];

const slide = 'relative size-full flex-none snap-center transition-[opacity,scale] duration-[700ms] ease-expo mouse:absolute mouse:inset-0';

type Props = {
  product: Product;
  hidden?: boolean;
  /** Shows this yarn first, when the shop is filtered to it. */
  yarnId?: string;
  /** Heading level matching the parent section hierarchy (`h2` under page `h1`, `h3` under `h2`). */
  headingAs?: 'h2' | 'h3';
};

/**
 * A listing card. The photo opens the quick view on the colourway shown, and the name opens the
 * piece's page. A phone swipes the photo to see it worn and adds with the "+"; a mouse fades to the
 * worn photo and picks a size on the card. Swatches change the colourway, and adding uses it.
 */
export function ProductCard({ product, hidden = false, yarnId, headingAs: Heading = 'h3' }: Props) {
  const t = useTranslations('product');
  const { yarnById } = useShop();
  const { text, price, categoryName } = useShopText();
  const sizeLabel = useSizeLabel();
  const addToBag = useAddToBag();
  const openQuickView = useUiStore((s) => s.openQuickView);
  const saved = useWishStore((s) => s.ids.includes(product.id));
  const toggleWish = useWishStore((s) => s.toggle);
  const { colorways, sizes, name, badges, images } = product.data;
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [onSecond, setOnSecond] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  const shown = colorways.find((c) => c.id === pickedId) ?? colorways.find((c) => c.yarnId === yarnId) ?? colorways[0]!;
  // Only a worn shot of the colour on show: one of another colour would hide the shopper's choice.
  const worn = images.filter((image) => image.colorwayId === undefined || image.colorwayId === shown.id).at(-1);
  const href = `/shop/${product.slug}`;
  const hexOf = (id: string) => yarnById.get(id)?.hex;
  const yarnName = (id: string) => {
    const yarn = yarnById.get(id);
    return yarn ? text(yarn.name) : '';
  };
  const label = text(name);
  const shownYarn = yarnName(shown.yarnId);
  const frontAlt = shown.alt ? text(shown.alt) : shownYarn ? `${label} — ${shownYarn}` : label;
  const cardBadges = CARD_BADGES.filter((badge) => badges.includes(badge)).slice(0, 1);

  const pick = (id: string) => {
    setPickedId(id);
    scroller.current?.scrollTo({ left: 0, behavior: 'smooth' });
  };
  // Right-to-left scrolling counts down from zero, so only the distance matters.
  const track = (e: UIEvent<HTMLDivElement>) => setOnSecond(Math.abs(e.currentTarget.scrollLeft) > e.currentTarget.clientWidth / 2);
  const quickAdd = (from: HTMLElement) => {
    const only = sizes.length === 1 ? sizes[0] : undefined;
    if (only) addToBag(product, { colorwayId: shown.id, size: only }, from);
    else openQuickView(product.id, shown.id);
  };

  return (
    <article
      hidden={hidden}
      data-card
      data-testid="product-card"
      data-category={product.data.categoryId}
      className="group/card grid min-w-0 content-start gap-3 touchy:gap-2"
    >
      <div data-media className="relative aspect-[3/4] overflow-hidden rounded-[18px] touchy:rounded-[14px]" style={{ backgroundColor: tint(hexOf(shown.yarnId) ?? 'transparent', 16) }}>
        {/* A button can't hold a swipe, so the photo takes the pointer and the button below takes the keyboard. */}
        <div data-card-photo data-media-inner onClick={() => openQuickView(product.id, shown.id)} className="absolute inset-0 cursor-pointer transition-[scale] duration-200 [-webkit-tap-highlight-color:transparent] touchy:active:scale-[.985]">
          <div
            ref={scroller}
            onScroll={track}
            className="flex size-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] mouse:relative mouse:overflow-hidden [&::-webkit-scrollbar]:hidden"
          >
            <span className={cn(slide, worn ? 'mouse:group-hover/card:scale-[1.03] mouse:group-hover/card:opacity-0' : 'mouse:duration-[1400ms] mouse:group-hover/card:scale-[1.08]')}>
              <ProductArt product={product} colorwayId={shown.id} alt={frontAlt} className="w-[80%]" />
            </span>
            {worn ? (
              <span className={cn(slide, 'mouse:scale-[1.03] mouse:opacity-0 mouse:group-hover/card:scale-100 mouse:group-hover/card:opacity-100')}>
                <Image src={worn.src} loader={photoLoader} alt={text(worn.alt)} fill sizes="(max-width: 640px) 50vw, 25vw" draggable={false} className="object-cover select-none" />
              </span>
            ) : null}
          </div>
        </div>
        <button type="button" aria-label={`${t('view')}: ${label}`} onClick={() => openQuickView(product.id, shown.id)} className="pointer-events-none absolute inset-0 z-[1] rounded-[inherit] border-0 bg-transparent" />
        <ProductBadges badges={cardBadges} className="pointer-events-none absolute start-2.5 top-2.5 end-12 z-[2]" />
        <IconButton
          label={`${t('save')}: ${label}`}
          aria-pressed={saved}
          onClick={(e) => {
            toggleWish(product.id);
            if (!saved && motionAllowed()) gsap.fromTo(e.currentTarget.querySelector('svg'), { scale: 0.6 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, .4)' });
          }}
          className="absolute end-1 top-1 z-[3] size-11! hover:bg-bg/85 aria-pressed:[&_svg]:fill-accent aria-pressed:[&_svg]:stroke-accent"
        >
          <HeartIcon className="size-5 drop-shadow-[0_0_3px_rgb(255_255_255/.7)]" />
        </IconButton>

        {worn ? (
          <span aria-hidden="true" className="pointer-events-none absolute start-1/2 bottom-3 z-[2] hidden -translate-x-1/2 gap-1.5 touchy:flex rtl:translate-x-1/2">
            {[false, true].map((second) => (
              <span key={String(second)} className={cn('size-1.5 rounded-full shadow-[0_0_0_1px_rgb(0_0_0/.12)] transition-colors', second === onSecond ? 'bg-coal' : 'bg-bg/90')} />
            ))}
          </span>
        ) : null}

        <button
          type="button"
          aria-label={`${t('quickAdd')}: ${label}`}
          data-card-add
          onClick={(e) => quickAdd(e.currentTarget)}
          className="absolute end-1.5 bottom-1.5 z-[3] hidden size-11 place-items-center rounded-full border-0 bg-bg text-fg shadow-[0_6px_16px_-8px_rgb(0_0_0/.5)] active:bg-coal active:text-snow touchy:grid"
        >
          <PlusIcon className="size-5" />
        </button>

        <div className="absolute inset-x-2.5 bottom-2.5 z-[2] grid translate-y-[calc(100%+14px)] gap-2 rounded-[14px] bg-bg p-2.5 shadow-[0_16px_30px_-18px_rgb(0_0_0/.45)] transition-transform duration-[450ms] ease-expo group-focus-within/card:translate-y-0 group-hover/card:translate-y-0 touchy:hidden">
          <span className="text-[.78rem] font-bold text-muted">{t('quickAdd')}</span>
          <div className="flex gap-1">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                data-size={size}
                onClick={(e) => addToBag(product, { colorwayId: shown.id, size }, e.currentTarget)}
                className="flex-1 rounded-[9px] border border-line bg-bg py-[7px] text-[.8rem] font-semibold hover:border-coal hover:bg-coal hover:text-snow"
              >
                {sizeLabel(size)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div data-meta className="relative grid gap-1 touchy:gap-0">
        <div className="flex items-baseline justify-between gap-2.5 touchy:grid touchy:gap-0">
          <Heading className="min-w-0 font-latin text-[1.15rem] font-[650] tracking-[-0.02em] touchy:truncate touchy:text-[1rem]">
            {/* Stretched over the words, so the whole text block opens the piece. */}
            <Link href={href} className="no-underline after:absolute after:inset-0 hover:underline">
              {label}
            </Link>
          </Heading>
          <span className="font-bold tabular-nums whitespace-nowrap [unicode-bidi:plaintext] touchy:text-[.95rem]">{price(product)}</span>
        </div>
        <span className="text-[.88rem] text-muted touchy:hidden">{text(product.data.material)}</span>
        <span className="sr-only">{categoryName(product)}</span>
        <span role="group" aria-label={t('colour')} className="relative z-[1] -ms-1.5 flex flex-wrap justify-self-start touchy:-ms-2.5">
          {colorways.map((colorway) => (
            <button
              key={colorway.id}
              type="button"
              aria-label={t('showIn', { colour: yarnName(colorway.yarnId) })}
              aria-pressed={colorway.id === shown.id}
              data-swatch={colorway.yarnId}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setPickedId(colorway.id)}
              onClick={() => pick(colorway.id)}
              className="group/swatch grid size-7 place-items-center rounded-full border-0 bg-transparent p-0 touchy:size-10"
            >
              <span
                className="size-3.5 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/.18)] outline-[1.5px] outline-offset-2 outline-transparent transition-[outline-color] group-aria-pressed/swatch:outline-coal touchy:size-[18px]"
                style={{ backgroundColor: hexOf(colorway.yarnId) }}
              />
            </button>
          ))}
        </span>
      </div>
    </article>
  );
}
