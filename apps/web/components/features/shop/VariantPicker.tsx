'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import type { Product, Size } from '@nexs/core';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { gsap } from '@/lib/motion/gsap';
import { motionAllowed } from '@/lib/motion/use-motion';
import { useShop } from './ShopProvider';
import { useSizeLabel } from './use-size-label';
import { useShopText } from '@/lib/shop/use-shop-text';

const chip =
  'min-w-12 rounded-full border-[1.5px] border-dashed border-coal/35 bg-transparent px-3 py-[11px] text-[.9rem] font-semibold no-underline aria-pressed:border-solid aria-pressed:border-coal aria-pressed:bg-coal aria-pressed:text-snow';

/** A colourway and, once the shopper has picked one, a size. */
export type Choice = { colorwayId: string; size: Size | null };

/**
 * Colourway and size choice for one piece. The first colourway is preselected; the size is not,
 * because a size picked for someone is a size they may not have meant. A one-size piece has
 * nothing to choose, so it starts chosen.
 */
export function useSelection(product: Product, startColorwayId?: string) {
  const [colorwayId, setColorwayId] = useState(startColorwayId ?? product.defaultColorwayId);
  const only = product.data.sizes.length === 1 ? product.data.sizes[0]! : null;
  const [size, setSize] = useState<Size | null>(only);
  const selection: Choice = { colorwayId, size };
  return { selection, setColorwayId, setSize };
}

type Props = {
  product: Product;
  selection: Choice;
  onColorway: (id: string) => void;
  onSize: (size: Size) => void;
  /** Called when the "Custom" size link is followed. */
  onCustom?: () => void;
  /** Set beside the "Size" heading, such as a link to the size guide. */
  sizeAction?: ReactNode;
  /** How many times the shopper tried to add without a size; each try nudges the sizes. 0 is none. */
  missingSize?: number;
};

export function VariantPicker({
  product,
  selection,
  onColorway,
  onSize,
  onCustom,
  sizeAction,
  missingSize = 0,
}: Props) {
  const t = useTranslations('product');
  const { yarnById } = useShop();
  const { text } = useShopText();
  const sizeLabel = useSizeLabel();
  const sizes = useRef<HTMLDivElement>(null);

  // A short sideways nudge: "here". Small and quick, so it reads as a pointer, not an error.
  useEffect(() => {
    if (!missingSize || !motionAllowed() || !sizes.current) return;
    gsap.fromTo(
      sizes.current,
      { x: 0 },
      {
        keyframes: { x: [0, -7, 6, -4, 2, 0] },
        duration: 0.45,
        ease: 'power2.out',
        clearProps: 'transform',
      },
    );
  }, [missingSize]);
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
              className="size-10 rounded-full border-0 shadow-[inset_0_0_0_1px_rgb(0_0_0/.18)] aria-pressed:outline-2 aria-pressed:outline-offset-[3px] aria-pressed:outline-coal"
            />
          ))}
        </div>
      </div>
      <div data-size-picker>
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-[.85rem] font-bold">
            {t('size')}
            {selection.size ? ` · ${sizeLabel(selection.size)}` : null}
          </p>
          {sizeAction}
        </div>
        <div
          ref={sizes}
          role="group"
          aria-label={t('size')}
          className={cn(
            'mt-2.5 flex flex-wrap gap-2 rounded-[22px] transition-shadow max-[640px]:gap-1.5',
            missingSize > 0 && 'shadow-[0_0_0_2px_var(--color-rose),0_0_0_6px_var(--color-bg)]',
          )}
        >
          {product.data.sizes.map((size) => (
            <button
              key={size}
              type="button"
              aria-pressed={size === selection.size}
              onClick={() => onSize(size)}
              className={chip}
            >
              {sizeLabel(size)}
            </button>
          ))}
          {product.data.customSizing ? (
            <Link
              href={{ pathname: '/studio', query: { from: product.slug, step: 'measurements' } }}
              onClick={onCustom}
              className={chip}
            >
              {t('customSize')}
            </Link>
          ) : null}
        </div>
        <p
          aria-live="polite"
          className="mt-2 min-h-[1.2em] text-[.85rem] font-semibold text-[color-mix(in_oklab,var(--color-rose)_70%,var(--color-coal))]"
        >
          {missingSize > 0 ? t('chooseSizeFirst') : null}
        </p>
      </div>
    </>
  );
}
