import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  id: string;
  url: string;
  unitPriceSek: number;
  unitWeightKg: number;
  qty: number;
  size?: string;
  color?: string;
  note?: string;
};

export type CartItemInput = Omit<CartItem, "id">;

type OrderState = {
  items: CartItem[];
  addItem: (item: CartItemInput) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
};


export const useOrderStore = create<OrderState>()(
  persist(
    (set) => ({
      items: [],

      addItem: (item) =>
        set((state) => ({
          items: [...state.items, {...item, id: crypto.randomUUID(), }, ],
        })),

      removeItem: (id) =>
        set((state) => ({
          items: state.items.filter((i) => i.id !== id),
        })),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "true-sweden-order", // ключ в localStorage
    }
  )
);