import { create } from 'zustand';

type ListingState = {
  /** A category chosen elsewhere on the page (a category tile); the grid applies it. */
  request: { category: string; n: number } | null;
  requestCategory: (category: string) => void;
};

export const useListingStore = create<ListingState>()((set, get) => ({
  request: null,
  requestCategory: (category) => set({ request: { category, n: (get().request?.n ?? 0) + 1 } }),
}));
