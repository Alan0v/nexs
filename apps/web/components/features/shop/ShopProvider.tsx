'use client';

import { createContext, use, useEffect, useMemo, type ReactNode } from 'react';
import type { CurrencyCode, RegionId } from '@nexs/config';
import { Product, type Category, type ProductData, type Yarn } from '@nexs/core';
import { useCartStore } from '@/lib/stores/cart-store';
import { useRecentStore } from '@/lib/stores/recent-store';
import { useWishStore } from '@/lib/stores/wish-store';

export type ShopData = {
  regionId: RegionId;
  currency: CurrencyCode;
  products: ProductData[];
  /** Unfiltered catalogue across all currencies so carts/orders retain names on region change. */
  allProducts?: ProductData[];
  categories: Category[];
  yarns: Yarn[];
};

type ShopValue = {
  regionId: RegionId;
  currency: CurrencyCode;
  /** Products sold in the shopper's currency, in featured order. */
  products: Product[];
  categories: Category[];
  yarns: Yarn[];
  productById: ReadonlyMap<string, Product>;
  allProductById: ReadonlyMap<string, Product>;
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
    const productById = new Map(products.map((p) => [p.id, p]));
    const allProductById = new Map(productById);
    for (const item of data.allProducts ?? []) {
      if (!allProductById.has(item.id)) allProductById.set(item.id, Product.fromData(item));
    }
    return {
      regionId: data.regionId,
      currency: data.currency,
      products,
      categories: data.categories,
      yarns: data.yarns,
      productById,
      allProductById,
      yarnById: new Map(data.yarns.map((y) => [y.id, y])),
    };
  }, [data]);

  // Saved bags are not pruned here: lines the shop no longer sells stay visible so checkout can
  // tell the shopper and let them remove each one.
  useEffect(() => {
    void useCartStore.persist.rehydrate();
    void useWishStore.persist.rehydrate();
    void useRecentStore.persist.rehydrate();
  }, [value]);

  return <ShopContext value={value}>{children}</ShopContext>;
}

export function useShop() {
  const value = use(ShopContext);
  if (!value) throw new Error('useShop must be used inside <ShopProvider>');
  return value;
}
