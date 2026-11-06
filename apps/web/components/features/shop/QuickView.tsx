'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Product } from '@nexs/core';
import { CloseIcon } from '@/components/ui/icons';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { useAddToBag } from '@/components/features/cart/use-add-to-bag';
import { Link } from '@/i18n/navigation';
import { tint } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useUiStore } from '@/lib/stores/ui-store';
import { ProductArt } from './ProductArt';
import { ProductBadges } from './ProductBadges';
import { useShop } from './ShopProvider';
import { useSelection, VariantPicker } from './VariantPicker';

function QuickViewBody({ product, onClose }: { product: Product; onClose: () => void }) {
  const t = useTranslations('product');
  const { yarnById } = useShop();
  const { text, price } = useShopText();
  const addToBag = useAddToBag();
  const { selection, setColorwayId, setSize } = useSelection(product);
  const colorway = product.data.colorways.find((c) => c.id === selection.colorwayId);
  const hex = colorway && yarnById.get(colorway.yarnId)?.hex;

  return (
    <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] max-[900px]:grid-cols-1">
      <div
        className="relative grid min-h-[520px] place-items-center overflow-hidden transition-colors duration-500 ease-expo max-[900px]:aspect-[3/4] max-[900px]:min-h-0"
        style={{ backgroundColor: hex ? tint(hex, 18) : undefined }}
      >
        <ProductBadges badges={product.data.badges} className="absolute start-3 top-3 z-[2]" />
        <ProductArt product={product} colorwayId={selection.colorwayId} className="w-[78%] max-w-[380px]" sizes="(max-width: 900px) 100vw, 50vw" />
      </div>
      <div className="grid content-start gap-[18px] p-[34px] max-[640px]:p-[22px]">
        <div>
          <h2 id="quick-view-name" className="font-latin text-[2.2rem] leading-none tracking-[-0.02em]">
            {text(product.data.name)}
          </h2>
          <p className="mt-2 text-[.88rem] text-muted">{text(product.data.material)}</p>
        </div>
        <span className="text-[1.2rem] font-bold tabular-nums [unicode-bidi:plaintext]">{price(product)}</span>
        <VariantPicker product={product} selection={selection} onColorway={setColorwayId} onSize={setSize} onCustom={onClose} />
        <Button
          variant="primary"
          wide
          onClick={(e) => {
            addToBag(product, selection, e.currentTarget);
            onClose();
          }}
        >
          {t('addToBag')}
        </Button>
        <ButtonLink variant="stitch" wide href={{ pathname: '/studio', query: { from: product.slug } }} onClick={onClose}>
          {t('customise')}
        </ButtonLink>
        <Link href={`/shop/${product.slug}`} onClick={onClose} className="justify-self-center text-[.9rem] font-semibold underline underline-offset-4" data-testid="full-details">
          {t('fullDetails')}
        </Link>
      </div>
    </div>
  );
}

/** Quick view dialog, opened from product cards, search results and the hero shop window. */
export function QuickView() {
  const t = useTranslations('common');
  const id = useUiStore((s) => s.quickViewId);
  const close = useUiStore((s) => s.closeQuickView);
  const { productById } = useShop();
  const [shownId, setShownId] = useState(id);
  if (id && id !== shownId) setShownId(id);
  const product = shownId ? productById.get(shownId) : undefined;

  return (
    <Dialog open={id !== null} onClose={close} aria-labelledby="quick-view-name">
      <IconButton label={t('close')} onClick={close} className="absolute end-3 top-3 z-[3] bg-bg">
        <CloseIcon />
      </IconButton>
      {product ? <QuickViewBody key={product.id} product={product} onClose={close} /> : null}
    </Dialog>
  );
}
