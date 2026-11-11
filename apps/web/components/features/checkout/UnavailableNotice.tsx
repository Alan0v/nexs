'use client';

import { useTranslations } from 'next-intl';
import { Cart, type CheckoutQuote } from '@nexs/core';
import { useShop } from '@/components/features/shop/ShopProvider';
import { useSizeLabel } from '@/components/features/shop/use-size-label';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useCartStore } from '@/lib/stores/cart-store';

/**
 * Bag lines the shop cannot sell any more (removed piece, size or colour, or no price in this
 * region). An order with such a line is refused, so each one can be removed right here.
 */
export function UnavailableNotice({ items }: { items: CheckoutQuote['unavailable'] }) {
  const t = useTranslations('checkout.unavailable');
  const remove = useCartStore((s) => s.remove);
  const { allProductById } = useShop();
  const { text } = useShopText();
  const sizeLabel = useSizeLabel();

  return (
    <section
      aria-labelledby="unavailable-title"
      data-testid="unavailable-notice"
      className="grid gap-2 rounded-2xl border-[1.5px] border-solid border-gold bg-gold/10 p-4"
    >
      <h2 id="unavailable-title" className="text-[1.05rem]">
        {t('title')}
      </h2>
      <p className="text-[.9rem] text-muted">{t('body')}</p>
      <ul className="grid">
        {items.map(({ line, reason }) => {
          const product = allProductById.get(line.productId);
          const name = product ? text(product.data.name) : t('unknownItem');
          return (
            <li key={Cart.keyOf(line)} className="flex items-center justify-between gap-3 border-t border-dashed border-line py-2.5">
              <div className="min-w-0">
                <div className="font-semibold">
                  {name}
                  {product ? <span className="font-normal text-muted"> · {sizeLabel(line.size)}</span> : null}
                </div>
                <div className="text-[.85rem] text-muted">{t(`reason.${reason}`)}</div>
              </div>
              <button
                type="button"
                onClick={() => remove(Cart.keyOf(line))}
                className="flex-none rounded-full border-[1.5px] border-dashed border-coal bg-transparent px-3.5 py-1.5 text-[.85rem] font-semibold hover:border-solid hover:bg-coal hover:text-snow"
              >
                {t('remove')}
                <span className="sr-only"> {name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
