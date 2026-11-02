import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Cart, cartSchema, type CartData, type CartLine } from '@nexs/core';
import { fieldStorage } from './browser-storage';

type CartState = {
  cart: CartData;
  add: (line: Omit<CartLine, 'quantity'>, quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  /** Drops lines the catalogue no longer sells (old saved bags). */
  retain: (keep: (line: CartLine) => boolean) => void;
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
      retain: (keep) =>
        set(change((c) => c.lines.filter((l) => !keep(l)).reduce((next, l) => next.remove(Cart.keyOf(l)), c))),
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
