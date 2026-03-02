// src/lib/orderStorage.ts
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

export type OrderFormState = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  npCity: string;
  npBranch: string;
  comment: string;
};

export type OrderPersisted = {
  items: CartItem[];
  form: OrderFormState;
  dutyRate: number;
  sekToUsdRate: number;
};

export const ORDER_STORAGE_KEY = "true_sweden_order_v3";

export const defaultForm: OrderFormState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  npCity: "",
  npBranch: "",
  comment: "",
};

export const defaultState: OrderPersisted = {
  items: [],
  form: defaultForm,
  dutyRate: 0.1,
  sekToUsdRate: 0.095,
};

export function loadOrder(): OrderPersisted {
  if (typeof window === "undefined") return defaultState;

  try {
    const raw = localStorage.getItem(ORDER_STORAGE_KEY);
    if (!raw) return defaultState;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaultState;

    const items = Array.isArray(parsed.items) ? parsed.items : [];
    const form = parsed.form && typeof parsed.form === "object" ? parsed.form : defaultForm;

    const dutyRate = typeof parsed.dutyRate === "number" ? parsed.dutyRate : 0.1;
    const sekToUsdRate = typeof parsed.sekToUsdRate === "number" ? parsed.sekToUsdRate : 0.095;

    return { items, form, dutyRate, sekToUsdRate };
  } catch {
    return defaultState;
  }
}

export function saveOrder(partial: Partial<OrderPersisted>) {
  if (typeof window === "undefined") return;

  try {
    const current = loadOrder();
    const next: OrderPersisted = {
      ...current,
      ...partial,
      form: partial.form ? { ...current.form, ...partial.form } : current.form,
      items: partial.items ? partial.items : current.items,
    };
    localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function clearOrder() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(ORDER_STORAGE_KEY);
  } catch {
    // ignore
  }
}

// Clears ALL client-side persisted order/cart state (used when user changes)
export function clearAllOrderStorage() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(ORDER_STORAGE_KEY);
    localStorage.removeItem("true_sweden_order_session_v3");
    localStorage.removeItem("true_sweden_order_v3");
  } catch {
    // ignore
  }
}
