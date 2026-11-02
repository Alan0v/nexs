import { useCallback } from 'react';
import { useTranslations } from 'next-intl';
import type { Product, Size } from '@nexs/core';
import { useSizeLabel } from '@/components/features/shop/use-size-label';
import { flyKnotToBag, pulseBag } from '@/lib/motion/fly-knot';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useCartStore } from '@/lib/stores/cart-store';
import { useUiStore } from '@/lib/stores/ui-store';

export type Selection = { colorwayId: string; size: Size };

/**
 * Adds a piece to the bag, then confirms with a toast. When `from` is given, a knot flies from
 * that element into the bag button first (not under reduced motion).
 */
export function useAddToBag() {
  const t = useTranslations('product');
  const add = useCartStore((s) => s.add);
  const showToast = useUiStore((s) => s.showToast);
  const { text } = useShopText();
  const sizeLabel = useSizeLabel();

  return useCallback(
    (product: Product, { colorwayId, size }: Selection, from?: Element | null) => {
      add({ productId: product.id, colorwayId, size });
      const done = () => {
        showToast(`${t('added')} · ${text(product.data.name)} · ${sizeLabel(size)}`);
        pulseBag();
      };
      if (from) flyKnotToBag(from, done);
      else done();
    },
    [add, showToast, t, text, sizeLabel],
  );
}
