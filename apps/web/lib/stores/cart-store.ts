import { useMemo, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Cart, cartSchema, type CartData, type CartLine } from '@nexs/core';
import { fieldStorage } from './browser-storage';

type CartState = {
  cart: CartData;
  add: (line: Omit<CartLine, 'quantity'>, quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  /** Empties the bag, after an order has been placed. */
  clear: () => void;
};

/** Every change goes through the domain `Cart`, which validates it and caps quantities. */
const change = (fn: (cart: Cart) => Cart) => (state: CartState) => ({ cart: fn(Cart.fromData(state.cart)).toData() });

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      cart: Cart.empty().toData(),
      add: (line, quantity = 1) => set(change((c) => c.add(line, quantity))),
      setQuantity: (key, quantity) => set(change((c) => c.setQuantity(key, quantity))),
      remove: (key) => set(change((c) => c.remove(key))),
      clear: () => set({ cart: Cart.empty().toData() }),
    }),
    {
      name: 'nexs-cart',
      skipHydration: true,
      partialize: (state) => ({ cart: state.cart }),
      storage: fieldStorage<CartState, 'cart'>('cart', (raw) => {
        const parsed = cartSchema.safeParse(raw);
        return parsed.success ? parsed.data : null;
      }),
    },
  ),
);

export function useBag() {
  const data = useCartStore((s) => s.cart);
  const cart = useMemo(() => Cart.fromData(data), [data]);
  return { cart, count: cart.count };
}

/**
 * True once the saved bag has been read from localStorage. The store skips hydration so the server
 * and first client render agree (empty); pages that must not flash "empty bag" wait for this.
 */
export function useCartHydrated() {
  return useSyncExternalStore(
    (notify) => useCartStore.persist.onFinishHydration(notify),
    () => useCartStore.persist.hasHydrated(),
    () => false,
  );
}
