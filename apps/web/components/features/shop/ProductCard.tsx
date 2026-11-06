'use client';

import { useState, type CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import type { Product } from '@nexs/core';
import { HeartIcon } from '@/components/ui/icons';
import { IconButton } from '@/components/ui/IconButton';
import { useAddToBag } from '@/components/features/cart/use-add-to-bag';
import { Link } from '@/i18n/navigation';
import { gsap } from '@/lib/motion/gsap';
import { motionAllowed } from '@/lib/motion/use-motion';
import { tint } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useUiStore } from '@/lib/stores/ui-store';
import { useWishStore } from '@/lib/stores/wish-store';
import { ProductArt } from './ProductArt';
import { ProductBadges } from './ProductBadges';
import { useShop } from './ShopProvider';
import { useSizeLabel } from './use-size-label';

const view = 'absolute inset-0 transition-[opacity,scale] duration-[700ms] ease-expo';

/** A listing card. Swatches change the colourway shown, and quick add uses that colourway. */
export function ProductCard({ product, hidden = false }: { product: Product; hidden?: boolean }) {
  const t = useTranslations('product');
  const { yarnById } = useShop();
  const { text, price, categoryName } = useShopText();
  const sizeLabel = useSizeLabel();
  const addToBag = useAddToBag();
  const openQuickView = useUiStore((s) => s.openQuickView);
  const saved = useWishStore((s) => s.ids.includes(product.id));
  const toggleWish = useWishStore((s) => s.toggle);
  const { colorways, sizes, name } = product.data;
  const [shownId, setShownId] = useState(colorways[0]!.id);

  const at = colorways.findIndex((c) => c.id === shownId);
  const shown = colorways[at]!;
  const next = colorways[(at + 1) % colorways.length]!;
  const hexOf = (yarnId: string) => yarnById.get(yarnId)?.hex;
  const yarnName = (yarnId: string) => {
    const yarn = yarnById.get(yarnId);
    return yarn ? text(yarn.name) : '';
  };
  const label = text(name);

  return (
    <article
      hidden={hidden}
      data-card
      data-testid="product-card"
      data-category={product.data.categoryId}
      data-flip-id={product.id}
      className="group/card grid min-w-0 content-start gap-3"
    >
      <div
        className="relative aspect-[3/4] overflow-hidden rounded-[18px] bg-[var(--paper)] transition-colors duration-500 ease-expo group-hover/card:bg-[var(--tint)] after:pointer-events-none after:absolute after:inset-2 after:rounded-[12px] after:border-[1.5px] after:border-dashed after:border-coal/15"
        style={{ '--paper': tint(hexOf(shown.yarnId) ?? 'transparent', 16), '--tint': tint(hexOf(next.yarnId) ?? 'transparent', 22) } as CSSProperties}
      >
        <button type="button" aria-label={`${t('view')}: ${label}`} onClick={() => openQuickView(product.id)} className="absolute inset-0 z-[1] cursor-pointer border-0 bg-transparent" />
        <ProductBadges badges={product.data.badges} className="pointer-events-none absolute start-3 end-12 top-3 z-[2]" />
        <IconButton
          label={`${t('save')}: ${label}`}
          aria-pressed={saved}
          onClick={(e) => {
            toggleWish(product.id);
            if (!saved && motionAllowed()) gsap.fromTo(e.currentTarget.querySelector('svg'), { scale: 0.6 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, .4)' });
          }}
          className="absolute end-2 top-2 z-[3] bg-bg/85 hover:bg-bg aria-pressed:[&_svg]:fill-accent aria-pressed:[&_svg]:stroke-accent"
        >
          <HeartIcon className="size-5" />
        </IconButton>
        <div className="pointer-events-none absolute inset-0">
          <span className={`${view} group-hover/card:scale-[1.03] group-hover/card:opacity-0`}>
            <ProductArt product={product} colorwayId={shown.id} className="w-[80%]" />
          </span>
          <span className={`${view} scale-[1.03] opacity-0 group-hover/card:scale-100 group-hover/card:opacity-100`}>
            <ProductArt product={product} colorwayId={next.id} className="w-[80%]" />
          </span>
        </div>
        <div className="absolute inset-x-2.5 bottom-2.5 z-[2] grid translate-y-[calc(100%+14px)] gap-2 rounded-[14px] bg-bg p-2.5 shadow-[0_16px_30px_-18px_rgb(0_0_0/.45)] transition-transform duration-[450ms] ease-expo group-focus-within/card:translate-y-0 group-hover/card:translate-y-0 max-[640px]:hidden">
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
      <div className="grid gap-1">
        <div className="flex items-baseline justify-between gap-2.5 max-[640px]:grid max-[640px]:gap-0.5">
          <h3 className="min-w-0 font-latin text-[1.15rem] font-[650] tracking-[-0.02em]">
            <Link href={`/shop/${product.slug}`} className="no-underline hover:underline">
              {label}
            </Link>
          </h3>
          <span className="font-bold tabular-nums whitespace-nowrap [unicode-bidi:plaintext]">{price(product)}</span>
        </div>
        <span className="text-[.88rem] text-muted">{text(product.data.material)}</span>
        <span className="sr-only">{categoryName(product)}</span>
        {/* Small dots with a bigger hit area, so they stay easy to tap on a phone. */}
        <span role="group" aria-label={t('colour')} className="-ms-1.5 flex">
          {colorways.map((colorway) => (
            <button
              key={colorway.id}
              type="button"
              aria-label={t('showIn', { colour: yarnName(colorway.yarnId) })}
              aria-pressed={colorway.id === shown.id}
              data-swatch={colorway.yarnId}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setShownId(colorway.id)}
              onClick={() => setShownId(colorway.id)}
              className="group/swatch grid size-7 place-items-center rounded-full border-0 bg-transparent p-0"
            >
              <span
                className="size-3.5 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/.18)] outline-[1.5px] outline-offset-2 outline-transparent transition-[outline-color] group-aria-pressed/swatch:outline-coal"
                style={{ backgroundColor: hexOf(colorway.yarnId) }}
              />
            </button>
          ))}
        </span>
      </div>
    </article>
  );
}
