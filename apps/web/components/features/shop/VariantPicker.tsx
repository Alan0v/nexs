'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Product, Size } from '@nexs/core';
import { Link } from '@/i18n/navigation';
import { useShop } from './ShopProvider';
import { useSizeLabel } from './use-size-label';
import { useShopText } from '@/lib/shop/use-shop-text';
import type { Selection } from '@/components/features/cart/use-add-to-bag';

const chip =
  'min-w-12 rounded-full border-[1.5px] border-dashed border-coal/35 bg-transparent px-3 py-[9px] text-[.9rem] font-semibold no-underline aria-pressed:border-solid aria-pressed:border-coal aria-pressed:bg-coal aria-pressed:text-snow';

/** Colourway and size choice for one piece. The first colourway and a middle size are preselected. */
export function useSelection(product: Product) {
  const [colorwayId, setColorwayId] = useState(product.defaultColorwayId);
  const [size, setSize] = useState<Size>(product.hasSize('M') ? 'M' : product.data.sizes[0]!);
  const selection: Selection = { colorwayId, size };
  return { selection, setColorwayId, setSize };
}

type Props = {
  product: Product;
  selection: Selection;
  onColorway: (id: string) => void;
  onSize: (size: Size) => void;
  /** Called when the "Custom" size link is followed. */
  onCustom?: () => void;
};

export function VariantPicker({ product, selection, onColorway, onSize, onCustom }: Props) {
  const t = useTranslations('product');
  const { yarnById } = useShop();
  const { text } = useShopText();
  const sizeLabel = useSizeLabel();
  const yarnName = (colorwayId: string) => {
    const colorway = product.data.colorways.find((c) => c.id === colorwayId);
    const yarn = colorway && yarnById.get(colorway.yarnId);
    return yarn ? text(yarn.name) : '';
  };

  return (
    <>
      <div>
        <p className="text-[.85rem] font-bold">
          {t('colour')} · {yarnName(selection.colorwayId)}
        </p>
        <div role="group" aria-label={t('colour')} className="mt-2.5 flex flex-wrap gap-2">
          {product.data.colorways.map((colorway) => (
            <button
              key={colorway.id}
              type="button"
              aria-label={yarnName(colorway.id)}
              aria-pressed={colorway.id === selection.colorwayId}
              onClick={() => onColorway(colorway.id)}
              style={{ backgroundColor: yarnById.get(colorway.yarnId)?.hex }}
              className="size-[34px] rounded-full border-0 shadow-[inset_0_0_0_1px_rgb(0_0_0/.18)] aria-pressed:outline-2 aria-pressed:outline-offset-[3px] aria-pressed:outline-coal"
            />
          ))}
        </div>
      </div>
      <div>
        <p className="text-[.85rem] font-bold">{t('size')}</p>
        <div role="group" aria-label={t('size')} className="mt-2.5 flex flex-wrap gap-2">
          {product.data.sizes.map((size) => (
            <button key={size} type="button" aria-pressed={size === selection.size} onClick={() => onSize(size)} className={chip}>
              {sizeLabel(size)}
            </button>
          ))}
          {product.data.customSizing ? (
            <Link href={{ pathname: '/studio', query: { from: product.slug, step: 'measurements' } }} onClick={onCustom} className={chip}>
              {t('customSize')}
            </Link>
          ) : null}
        </div>
      </div>
    </>
  );
}
