"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  key: string; // productId|size|color
  productId: string;
  slug: string;
  name: string;
  image?: string;
  price: number;
  compareAtPrice?: number;
  size: string;
  color: string;
  quantity: number;
  maxStock: number;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (item: Omit<CartItem, "key">, options?: { silent?: boolean }) => void;
  remove: (key: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  clear: () => void;
  count: () => number;
  subtotal: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      add: (item) => {
        const key = `${item.productId}|${item.size}|${item.color}`;
        const items = [...get().items];
        const existing = items.findIndex((i) => i.key === key);
        if (existing >= 0) {
          const current = items[existing]!;
          items[existing] = {
            ...current,
            quantity: Math.min(current.quantity + item.quantity, Math.max(1, item.maxStock)),
          };
        } else {
          items.push({ ...item, key });
        }
        set({ items });
      },
      remove: (key) => set({ items: get().items.filter((i) => i.key !== key) }),
      setQuantity: (key, quantity) =>
        set({
          items: get().items.map((i) =>
            i.key === key
              ? { ...i, quantity: Math.max(1, Math.min(quantity, Math.max(1, i.maxStock))) }
              : i,
          ),
        }),
      clear: () => set({ items: [] }),
      count: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: () => get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    }),
    { name: "snigdho-cart", partialize: (state) => ({ items: state.items }) },
  ),
);

/** Total item count that is hydration-safe for the header badge. */
export function useCartCount(): number {
  return useCart((state) => state.items.reduce((sum, i) => sum + i.quantity, 0));
}
