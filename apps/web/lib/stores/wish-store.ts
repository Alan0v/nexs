import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { fieldStorage } from './browser-storage';

type WishState = {
  ids: string[];
  toggle: (id: string) => void;
};

export const useWishStore = create<WishState>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) => set((s) => ({ ids: s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id] })),
    }),
    {
      name: 'nexs-wish',
      skipHydration: true,
      partialize: (state) => ({ ids: state.ids }),
      storage: fieldStorage<WishState, 'ids'>('ids', (raw) =>
        Array.isArray(raw) && raw.every((x) => typeof x === 'string') ? (raw as string[]) : null,
      ),
    },
  ),
);
