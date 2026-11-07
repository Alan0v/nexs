'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Product } from '@nexs/core';
import { CloseIcon } from '@/components/ui/icons';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { useAddToBag } from '@/components/features/cart/use-add-to-bag';
import { tint } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useUiStore } from '@/lib/stores/ui-store';
import { ProductMedia } from './ProductMedia';
import { useShop } from './ShopProvider';
import { useSizeLabel } from './use-size-label';
import { useSelection, VariantPicker } from './VariantPicker';

/** Below this width the quick view is a sheet from the bottom edge, within reach of the thumb. */
const sheet =
  'max-[900px]:mx-auto max-[900px]:mt-auto max-[900px]:mb-0 max-[900px]:max-h-[92dvh] max-[900px]:max-w-[640px] max-[900px]:translate-y-full max-[900px]:scale-100 max-[900px]:rounded-b-none max-[900px]:opacity-100 max-[900px]:transition-[translate] max-[900px]:duration-[400ms] max-[900px]:data-[open]:translate-y-0';

function QuickViewBody({
  product,
  startColorwayId,
  onClose,
}: {
  product: Product;
  startColorwayId?: string;
  onClose: () => void;
}) {
  const t = useTranslations('product');
  const { yarnById } = useShop();
  const { text, price } = useShopText();
  const sizeLabel = useSizeLabel();
  const addToBag = useAddToBag();
  const { selection, setColorwayId, setSize } = useSelection(product, startColorwayId);
  const [missingSize, setMissingSize] = useState(0);
  const colorway = product.data.colorways.find((c) => c.id === selection.colorwayId);
  const hex = colorway && yarnById.get(colorway.yarnId)?.hex;

  return (
    <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] max-[900px]:grid-cols-1">
      <ProductMedia
        changed={selection.colorwayId !== (startColorwayId ?? product.defaultColorwayId)}
        key={selection.colorwayId}
        product={product}
        colorwayId={selection.colorwayId}
        paper={hex ? tint(hex, 18) : undefined}
        compact
      />
      <div className="grid content-start gap-[18px] p-[34px] max-[900px]:gap-4 max-[900px]:px-[18px] max-[900px]:pt-4 max-[900px]:pb-0">
        <div className="max-[900px]:flex max-[900px]:items-start max-[900px]:justify-between max-[900px]:gap-3">
          <div className="min-w-0">
            <h2
              id="quick-view-name"
              className="font-latin text-[2.2rem] leading-none tracking-[-0.02em] max-[900px]:text-[1.5rem]"
            >
              {text(product.data.name)}
            </h2>
            <p className="mt-2 text-[.88rem] text-muted max-[900px]:mt-1">
              {text(product.data.material)}
            </p>
          </div>
          <span className="mt-[18px] block text-[1.2rem] font-bold tabular-nums whitespace-nowrap [unicode-bidi:plaintext] max-[900px]:mt-0 max-[900px]:text-[1.05rem]">
            {price(product)}
          </span>
        </div>
        <VariantPicker
          product={product}
          selection={selection}
          onColorway={setColorwayId}
          onSize={(size) => {
            setSize(size);
            setMissingSize(0);
          }}
          onCustom={onClose}
          missingSize={missingSize}
        />
        {/* Stays in view while the sheet scrolls, so the buttons never fall off a short screen. */}
        <div className="sticky bottom-0 z-[2] grid gap-2.5 bg-bg max-[900px]:-mx-[18px] max-[900px]:grid-cols-[1.4fr_1fr] max-[900px]:border-t max-[900px]:border-line max-[900px]:p-3 max-[900px]:pb-[max(12px,env(safe-area-inset-bottom))]">
          <Button
            variant="primary"
            wide
            className="whitespace-nowrap max-[900px]:px-3"
            onClick={(e) => {
              if (!selection.size) {
                setMissingSize((n) => n + 1);
                return;
              }
              addToBag(
                product,
                { colorwayId: selection.colorwayId, size: selection.size },
                e.currentTarget,
              );
              onClose();
            }}
          >
            {!selection.size
              ? t('chooseSize')
              : product.data.sizes.length === 1
                ? t('addToBag')
                : `${t('addToBag')} · ${sizeLabel(selection.size)}`}
          </Button>
          <ButtonLink
            variant="stitch"
            wide
            className="whitespace-nowrap max-[900px]:px-3"
            href={`/shop/${product.slug}`}
            onClick={onClose}
            data-testid="full-details"
          >
            {t('fullDetails')}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

/** Quick view, opened from product cards, search results and the home cover. */
export function QuickView() {
  const t = useTranslations('common');
  const id = useUiStore((s) => s.quickViewId);
  const startColorwayId = useUiStore((s) => s.quickViewColorwayId);
  const close = useUiStore((s) => s.closeQuickView);
  const { productById } = useShop();
  const [shownId, setShownId] = useState(id);
  if (id && id !== shownId) setShownId(id);
  const product = shownId ? productById.get(shownId) : undefined;

  return (
    <Dialog open={id !== null} onClose={close} aria-labelledby="quick-view-name" className={sheet}>
      <IconButton
        label={t('close')}
        onClick={close}
        className="absolute end-3 top-3 z-[4] bg-bg! shadow-[0_4px_12px_-6px_rgb(0_0_0/.4)]"
      >
        <CloseIcon />
      </IconButton>
      {product ? (
        <QuickViewBody
          key={`${product.id}-${startColorwayId}`}
          product={product}
          startColorwayId={startColorwayId ?? undefined}
          onClose={close}
        />
      ) : null}
    </Dialog>
  );
}
