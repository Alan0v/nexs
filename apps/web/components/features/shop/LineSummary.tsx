'use client';

import { useTranslations } from 'next-intl';
import type { Size } from '@nexs/core';
import { tint } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';
import { ProductArt } from './ProductArt';
import { useShop } from './ShopProvider';
import { useSizeLabel } from './use-size-label';

type Props = {
  productId: string;
  colorwayId: string;
  /** Already localised, so this works for a live quote and for a saved order snapshot alike. */
  name: string;
  size: Size;
  quantity: number;
  total: string;
};

/** One purchased piece: thumbnail, name, colour, size, quantity and line total. */
export function LineSummary({ productId, colorwayId, name, size, quantity, total }: Props) {
  const t = useTranslations('checkout.summary');
  const { productById, yarnById } = useShop();
  const { text } = useShopText();
  const sizeLabel = useSizeLabel();
  // The catalogue only holds pieces sold in the shopper's region, so an old order may not find its piece.
  const product = productById.get(productId);
  const yarn = yarnById.get(product?.data.colorways.find((c) => c.id === colorwayId)?.yarnId ?? '');

  return (
    <li className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3.5 border-b border-dashed border-line py-3.5 last:border-b-0">
      <span
        className="relative grid aspect-[3/4] place-items-center overflow-hidden rounded-xl bg-sunk"
        style={{ backgroundColor: yarn ? tint(yarn.hex, 20) : undefined }}
      >
        {product && <ProductArt product={product} colorwayId={colorwayId} className="w-[88%]" sizes="120px" />}
      </span>
      <div className="min-w-0">
        <div className="font-latin font-semibold tracking-[-0.02em]">{name}</div>
        <div className="text-[.85rem] text-muted">
          {yarn ? `${text(yarn.name)} · ` : ''}
          {sizeLabel(size)} · {t('quantity', { count: quantity })}
        </div>
      </div>
      <span className="font-bold tabular-nums whitespace-nowrap [unicode-bidi:plaintext]">{total}</span>
    </li>
  );
}
