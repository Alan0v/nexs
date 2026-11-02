import { create } from 'zustand';

type UiState = {
  cartOpen: boolean;
  searchOpen: boolean;
  menuOpen: boolean;
  quickViewId: string | null;
  toast: { id: number; text: string } | null;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  openQuickView: (productId: string) => void;
  closeQuickView: () => void;
  showToast: (text: string) => void;
};

let toastId = 0;

export const useUiStore = create<UiState>()((set) => ({
  cartOpen: false,
  searchOpen: false,
  menuOpen: false,
  quickViewId: null,
  toast: null,
  setCartOpen: (cartOpen) => set({ cartOpen }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  openQuickView: (quickViewId) => set({ quickViewId, searchOpen: false }),
  closeQuickView: () => set({ quickViewId: null }),
  showToast: (text) => set({ toast: { id: ++toastId, text } }),
}));
