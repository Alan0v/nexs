import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { fieldStorage } from './browser-storage';

const KEEP = 8;

type RecentState = {
  /** Newest first. */
  ids: string[];
  remember: (id: string) => void;
};

export const useRecentStore = create<RecentState>()(
  persist(
    (set) => ({
      ids: [],
      remember: (id) => set((s) => ({ ids: [id, ...s.ids.filter((x) => x !== id)].slice(0, KEEP) })),
    }),
    {
      name: 'nexs-recent',
      skipHydration: true,
      partialize: (state) => ({ ids: state.ids }),
      storage: fieldStorage<RecentState, 'ids'>('ids', (raw) =>
        Array.isArray(raw) && raw.every((x) => typeof x === 'string') ? (raw as string[]) : null,
      ),
    },
  ),
);
