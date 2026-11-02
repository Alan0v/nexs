'use client';

import { createContext, use, useEffect, useMemo, type ReactNode } from 'react';
import type { CurrencyCode } from '@nexs/config';
import { Product, type Category, type ProductData, type Yarn } from '@nexs/core';
import { useCartStore } from '@/lib/stores/cart-store';
import { useWishStore } from '@/lib/stores/wish-store';

export type ShopData = {
  currency: CurrencyCode;
  products: ProductData[];
  categories: Category[];
  yarns: Yarn[];
};

type ShopValue = {
  currency: CurrencyCode;
  /** Products sold in the shopper's currency, in featured order. */
  products: Product[];
  categories: Category[];
  yarns: Yarn[];
  productById: ReadonlyMap<string, Product>;
  yarnById: ReadonlyMap<string, Yarn>;
};

const ShopContext = createContext<ShopValue | null>(null);

/**
 * Carries the catalogue (plain data from the server) to client components and rebuilds the domain
 * `Product` objects there. Also restores the saved bag and wishlist once the page is interactive.
 */
export function ShopProvider({ data, children }: { data: ShopData; children: ReactNode }) {
  const value = useMemo<ShopValue>(() => {
    const products = data.products.map((p) => Product.fromData(p));
    return {
      currency: data.currency,
      products,
      categories: data.categories,
      yarns: data.yarns,
      productById: new Map(products.map((p) => [p.id, p])),
      yarnById: new Map(data.yarns.map((y) => [y.id, y])),
    };
  }, [data]);

  useEffect(() => {
    const { productById } = value;
    Promise.resolve(useCartStore.persist.rehydrate()).then(() =>
      useCartStore.getState().retain((line) => {
        const product = productById.get(line.productId);
        return !!product && product.hasColorway(line.colorwayId) && product.hasSize(line.size);
      }),
    );
    void useWishStore.persist.rehydrate();
  }, [value]);

  return <ShopContext value={value}>{children}</ShopContext>;
}

export function useShop() {
  const value = use(ShopContext);
  if (!value) throw new Error('useShop must be used inside <ShopProvider>');
  return value;
}
