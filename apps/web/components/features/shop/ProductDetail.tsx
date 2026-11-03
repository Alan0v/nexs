'use client';

import { useTranslations } from 'next-intl';
import { Button, ButtonLink } from '@/components/ui/Button';
import { useAddToBag } from '@/components/features/cart/use-add-to-bag';
import { tint } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';
import { ProductArt } from './ProductArt';
import { ProductBadges } from './ProductBadges';
import { useShop } from './ShopProvider';
import { useSelection, VariantPicker } from './VariantPicker';

/** The product page body: a large picture that follows the chosen colourway, and the purchase panel. */
export function ProductDetail({ productId }: { productId: string }) {
  const t = useTranslations('product');
  const { productById, yarnById } = useShop();
  const { text, price } = useShopText();
  const addToBag = useAddToBag();
  // The page has already returned notFound() for slugs outside the catalogue.
  const product = productById.get(productId)!;
  const { selection, setColorwayId, setSize } = useSelection(product);
  const hex = yarnById.get(product.data.colorways.find((c) => c.id === selection.colorwayId)?.yarnId ?? '')?.hex;

  return (
    <div className="wrap grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-[clamp(24px,5vw,72px)] py-[clamp(24px,4vw,56px)] max-[900px]:grid-cols-1">
      <div
        className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-[28px] transition-colors duration-500 ease-expo max-[900px]:aspect-[1/1]"
        style={{ backgroundColor: hex ? tint(hex, 18) : undefined }}
      >
        <ProductBadges badges={product.data.badges} className="absolute start-4 top-4 z-[2]" />
        <ProductArt product={product} colorwayId={selection.colorwayId} className="size-[80%]" />
      </div>
      <div className="grid content-start gap-[22px]">
        <div>
          <h1 className="font-latin text-[clamp(2.2rem,4.4vw,3.6rem)] leading-none tracking-[-0.03em]">{text(product.data.name)}</h1>
          <p className="label-mono mt-3 text-muted">
            {t('material')} · {text(product.data.material)}
          </p>
        </div>
        <span className="text-2xl font-bold tabular-nums [unicode-bidi:plaintext]" data-testid="product-price">
          {price(product)}
        </span>
        <p className="max-w-[52ch] text-muted">{text(product.data.description)}</p>
        <VariantPicker product={product} selection={selection} onColorway={setColorwayId} onSize={setSize} />
        <div className="grid gap-3">
          <Button variant="primary" wide onClick={(e) => addToBag(product, selection, e.currentTarget)}>
            {t('addToBag')}
          </Button>
          <ButtonLink variant="stitch" wide href={{ pathname: '/studio', query: { from: product.slug } }}>
            {t('customise')}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
