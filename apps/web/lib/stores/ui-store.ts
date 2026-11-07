import { create } from 'zustand';

type UiState = {
  cartOpen: boolean;
  searchOpen: boolean;
  menuOpen: boolean;
  quickViewId: string | null;
  /** The colourway the quick view opens on, when the shopper was already looking at one. */
  quickViewColorwayId: string | null;
  toast: { id: number; text: string } | null;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  openQuickView: (productId: string, colorwayId?: string) => void;
  closeQuickView: () => void;
  showToast: (text: string) => void;
};

let toastId = 0;

export const useUiStore = create<UiState>()((set) => ({
  cartOpen: false,
  searchOpen: false,
  menuOpen: false,
  quickViewId: null,
  quickViewColorwayId: null,
  toast: null,
  setCartOpen: (cartOpen) => set({ cartOpen }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  openQuickView: (quickViewId, colorwayId) => set({ quickViewId, quickViewColorwayId: colorwayId ?? null, searchOpen: false }),
  closeQuickView: () => set({ quickViewId: null }),
  showToast: (text) => set({ toast: { id: ++toastId, text } }),
}));
