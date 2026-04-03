import { ApiError } from "./api/http";

export type OrderStatus =
  | "PROCESSING"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "PURCHASED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

// Strict, investor-ready status transitions.
// Purpose: prevent impossible jumps and make ops predictable.
const ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  PROCESSING: ["AWAITING_PAYMENT", "CANCELLED"],
  AWAITING_PAYMENT: ["PAID", "CANCELLED"],
  PAID: ["PURCHASED"],
  PURCHASED: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export function assertAllowedTransition(from: OrderStatus, to: OrderStatus) {
  if (from === to) return;
  const allowed = ALLOWED[from] || [];
  if (!allowed.includes(to)) {
    throw new ApiError(
      "invalid_status_transition",
      409,
      `Invalid status transition: ${from} -> ${to}`
    );
  }
}

export function isTerminalStatus(s: OrderStatus) {
  return s === "DELIVERED" || s === "CANCELLED";
}
