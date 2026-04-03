"use client";

import React, { createContext, useContext, useMemo, useState } from "react";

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

type OrderContextValue = {
  items: CartItem[];
  addItem: (item: CartItemInput) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
};

const OrderContext = createContext<OrderContextValue | null>(null);

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

export function OrderProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const api = useMemo<OrderContextValue>(() => {
    return {
      items,
      addItem: (item) =>
        setItems((prev) => [{ ...item, id: uid() }, ...prev]),
      removeItem: (id) =>
        setItems((prev) => prev.filter((x) => x.id !== id)),
      clearCart: () => setItems([]),
    };
  }, [items]);

  return <OrderContext.Provider value={api}>{children}</OrderContext.Provider>;
}

export function useOrder() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error("useOrder() must be used inside <OrderProvider>");
  return ctx;
}
