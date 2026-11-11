'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { Cart, MAX_LINE_QUANTITY, Money, type CartLine } from '@nexs/core';
import { Spot } from '@/components/brand/Spot';
import { CloseIcon } from '@/components/ui/icons';
import { ButtonLink } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { IconButton } from '@/components/ui/IconButton';
import { ProductArt } from '@/components/features/shop/ProductArt';
import { useShop } from '@/components/features/shop/ShopProvider';
import { useSizeLabel } from '@/components/features/shop/use-size-label';
import { tint } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useBag, useCartStore } from '@/lib/stores/cart-store';
import { useUiStore } from '@/lib/stores/ui-store';

function CartLineItem({ line }: { line: CartLine }) {
  const t = useTranslations('cart');
  const reason = useTranslations('checkout.unavailable.reason');
  const { allProductById, yarnById, currency } = useShop();
  const { text, locale } = useShopText();
  const sizeLabel = useSizeLabel();
  const setQuantity = useCartStore((s) => s.setQuantity);
  const remove = useCartStore((s) => s.remove);
  const product = allProductById.get(line.productId);
  const key = Cart.keyOf(line);

  // A saved bag can hold a piece the shop no longer sells. Keep the row so it can be removed.
  if (!product) {
    return (
      <li className="flex items-center justify-between gap-3.5 border-b border-dashed border-line py-3.5 text-muted">
        <span>{t('unavailable')}</span>
        <button
          type="button"
          onClick={() => remove(key)}
          className="border-0 bg-transparent p-0 text-[.82rem] underline decoration-dashed underline-offset-4"
        >
          {t('remove')}
        </button>
      </li>
    );
  }

  const yarn = yarnById.get(product.data.colorways.find((c) => c.id === line.colorwayId)?.yarnId ?? '');
  const linePrice = product.priceIn(currency);
  const total = linePrice ? linePrice.multiply(line.quantity).format(locale) : reason('price_missing');

  return (
    <li className="grid grid-cols-[84px_minmax(0,1fr)_auto] items-center gap-3.5 border-b border-dashed border-line py-3.5">
      <span
        className="relative grid aspect-[3/4] place-items-center overflow-hidden rounded-xl"
        style={{ backgroundColor: yarn ? tint(yarn.hex, 20) : undefined }}
      >
        <ProductArt product={product} colorwayId={line.colorwayId} className="w-[88%]" sizes="84px" />
      </span>
      <div>
        <div className="font-latin font-semibold tracking-[-0.02em]">{text(product.data.name)}</div>
        <div className="text-[.85rem] text-muted">
          {yarn ? text(yarn.name) : ''} · {sizeLabel(line.size)}
        </div>
        <div className="mt-2 inline-flex items-center rounded-full border border-line">
          <button
            type="button"
            aria-label={t('decrease')}
            onClick={() => setQuantity(key, line.quantity - 1)}
            className="size-[30px] rounded-full border-0 bg-transparent"
          >
            −
          </button>
          <span className="min-w-[22px] text-center font-semibold tabular-nums">{line.quantity}</span>
          <button
            type="button"
            aria-label={t('increase')}
            disabled={line.quantity >= MAX_LINE_QUANTITY}
            onClick={() => setQuantity(key, line.quantity + 1)}
            className="size-[30px] rounded-full border-0 bg-transparent disabled:opacity-40"
          >
            +
          </button>
        </div>
      </div>
      <div className="grid justify-items-end gap-2">
        <span className="font-bold tabular-nums whitespace-nowrap [unicode-bidi:plaintext]">{total}</span>
        <button
          type="button"
          onClick={() => remove(key)}
          className="border-0 bg-transparent p-0 text-[.82rem] text-muted underline decoration-dashed underline-offset-4"
        >
          {t('remove')}
        </button>
      </div>
    </li>
  );
}

/** The bag, as a drawer from the inline-end edge. Totals come from the domain `Cart`. */
export function CartDrawer() {
  const t = useTranslations();
  const open = useUiStore((s) => s.cartOpen);
  const setOpen = useUiStore((s) => s.setCartOpen);
  const { allProductById, currency } = useShop();
  const { locale } = useShopText();
  const { cart } = useBag();

  const { subtotal, hasUnavailable } = useMemo(() => {
    let sum = Money.zero(currency);
    let priced = 0;
    let missing = false;
    for (const line of cart.lines) {
      const price = allProductById.get(line.productId)?.priceIn(currency);
      if (!price) {
        missing = true;
        continue;
      }
      sum = sum.add(price.multiply(line.quantity));
      priced += 1;
    }
    return {
      subtotal: priced > 0 ? sum.format(locale) : '—',
      hasUnavailable: missing,
    };
  }, [cart, allProductById, currency, locale]);

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      aria-labelledby="cart-title"
      data-testid="cart-drawer"
      className="w-[min(440px,100vw)]"
    >
      <div className="grid h-dvh grid-rows-[auto_1fr_auto] pb-[env(safe-area-inset-bottom,0px)]">
        <div className="wrap flex items-center justify-between border-b border-line pt-[calc(env(safe-area-inset-top,0px)+18px)] pb-3.5">
          <h2 id="cart-title" className="text-2xl">
            {t('cart.title')}
          </h2>
          <IconButton label={t('common.close')} onClick={() => setOpen(false)}>
            <CloseIcon />
          </IconButton>
        </div>

        {cart.isEmpty ? (
          <div className="grid content-start justify-items-center gap-3.5 px-5 py-[60px] text-center text-muted">
            <Spot name="state-empty-bag" live className="w-40" />
            <p>{t('cart.empty')}</p>
            <ButtonLink variant="stitch" href="/shop" onClick={() => setOpen(false)}>
              {t('hero.ctaShop')}
            </ButtonLink>
          </div>
        ) : (
          <ul className="wrap grid content-start gap-1 overflow-auto py-2">
            {cart.lines.map((line) => (
              <CartLineItem key={`${line.productId}:${line.colorwayId}:${line.size}`} line={line} />
            ))}
          </ul>
        )}

        {cart.isEmpty ? (
          <div />
        ) : (
          <div className="wrap grid gap-2.5 border-t border-line pt-4 pb-5">
            <div className="flex justify-between text-[1.05rem] font-bold">
              <span>{t('cart.subtotal')}</span>
              <span className="tabular-nums [unicode-bidi:plaintext]" data-testid="cart-subtotal">
                {subtotal}
              </span>
            </div>
            <p className="text-[.85rem] text-muted">{hasUnavailable ? t('checkout.unavailable.title') : t('cart.note')}</p>
            <ButtonLink variant="primary" wide href="/checkout" onClick={() => setOpen(false)}>
              {t('cart.checkout')}
            </ButtonLink>
          </div>
        )}
      </div>
    </Drawer>
  );
}
