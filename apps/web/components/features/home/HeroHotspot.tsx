'use client';

import { useTranslations } from 'next-intl';
import { useShop } from '@/components/features/shop/ShopProvider';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useUiStore } from '@/lib/stores/ui-store';

/** The shoppable dot on the hero sweater: opens the quick view of the first featured piece. */
export function HeroHotspot() {
  const t = useTranslations('product');
  const { products } = useShop();
  const { text, price } = useShopText();
  const openQuickView = useUiStore((s) => s.openQuickView);
  const featured = products[0];
  if (!featured) return null;
  const name = text(featured.data.name);

  return (
    <button
      type="button"
      aria-label={`${t('view')}: ${name}`}
      onClick={() => openQuickView(featured.id)}
      // The diorama is a picture and does not mirror, so the hotspot keeps a physical position.
      style={{ left: '32%', top: '50%' }}
      className="group absolute flex items-center gap-2.5 border-0 bg-transparent p-0 text-start"
    >
      <span className="relative size-[22px] flex-none rounded-full bg-accent shadow-[0_0_0_4px_var(--color-snow)] after:absolute after:-inset-1.5 after:animate-hotspot after:rounded-full after:border-2 after:border-accent motion-reduce:after:animate-none" />
      <span className="grid origin-left leading-tight rounded-[14px] bg-snow px-[13px] py-[9px] text-coal shadow-[0_14px_30px_-16px_rgb(0_0_0/.6)] transition-transform duration-[350ms] ease-expo group-hover:scale-[1.04] rtl:origin-right">
        <b className="font-latin text-[.95rem] tracking-[-0.02em]">{name}</b>
        <span className="text-[.82rem] text-muted tabular-nums [unicode-bidi:plaintext]">{price(featured)}</span>
      </span>
    </button>
  );
}
