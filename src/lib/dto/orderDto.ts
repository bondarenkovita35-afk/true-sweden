import type { Prisma } from "@prisma/client";

// Prisma model payload types (works reliably across TS moduleResolution modes)
export type OrderModel = Prisma.OrderGetPayload<{}>;
export type OrderEventModel = Prisma.OrderEventGetPayload<{}>;
export type OrderItemModel = Prisma.OrderItemGetPayload<{}>;
export type OrderReturnModel = Prisma.OrderReturnGetPayload<{}>;
/**
 * Single source of truth for the public-facing order number.
 * DB keeps `orderNo` (Int autoincrement). API/Frontend always consumes `publicNumber` (string).
 */
export function formatOrderNo(orderNo: number) {
  // TS-000123 (6 digits) — stable, human-friendly
  return `TS-${String(orderNo).padStart(6, "0")}`;
}

export function getPublicNumber(order: Pick<OrderModel, "id" | "orderNo">) {
  // orderNo is required in schema, but we keep a fallback for legacy data.
  return typeof (order as any).orderNo === "number" ? formatOrderNo((order as any).orderNo) : order.id.slice(0, 8);
}

export type OrderSummaryDTO = {
  id: string;
  publicNumber: string;
  status: OrderModel["status"];
  paymentStatus: OrderModel["paymentStatus"];
  totalSek: number;
  totalUsd: number;
  createdAt: string;
  trackingNumber: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  npBranch: string;
  weightKg: number;
  dutySek: number;
  returnStatus: OrderReturnModel["status"] | null;
};

export function mapOrderSummary(order: Pick<
  OrderModel,
  "id" | "orderNo" | "status" | "paymentStatus" | "totalSek" | "totalUsd" | "createdAt" | "trackingNumber" | "shippedAt" | "deliveredAt" | "npBranch" | "weightKg" | "dutySek"
> & { returnRequest?: Pick<OrderReturnModel, "status"> | null }) : OrderSummaryDTO {
  return {
    id: order.id,
    publicNumber: getPublicNumber(order),
    status: order.status,
    paymentStatus: order.paymentStatus,
    totalSek: Number(order.totalSek || 0),
    totalUsd: Number(order.totalUsd || 0),
    createdAt: order.createdAt.toISOString(),
    trackingNumber: order.trackingNumber ?? null,
    shippedAt: order.shippedAt ? order.shippedAt.toISOString() : null,
    deliveredAt: order.deliveredAt ? order.deliveredAt.toISOString() : null,
    npBranch: order.npBranch,
    weightKg: Number(order.weightKg || 0),
    dutySek: Number(order.dutySek || 0),
    returnStatus: order.returnRequest?.status ?? null,
  };
}

export type OrderEventDTO = {
  id: string;
  type: string;
  message: string;
  createdAt: string;
  actorId: string | null;
  actorEmail: string | null;
};

export function mapOrderEvent(e: Pick<OrderEventModel, "id" | "type" | "message" | "createdAt" | "actorId" | "actorEmail">): OrderEventDTO {
  return {
    id: e.id,
    type: e.type,
    message: e.message,
    createdAt: e.createdAt.toISOString(),
    actorId: e.actorId ?? null,
    actorEmail: e.actorEmail ?? null,
  };
}

export type OrderItemDTO = {
  id: string;
  url: string;
  qty: number;
  unitPriceSek: number;
  unitWeightKg: number;
  size: string | null;
  color: string | null;
  note: string | null;
};

export function mapOrderItem(i: OrderItemModel): OrderItemDTO {
  return {
    id: i.id,
    url: i.url,
    qty: i.qty,
    unitPriceSek: Number(i.unitPriceSek || 0),
    unitWeightKg: Number(i.unitWeightKg || 0),
    size: i.size ?? null,
    color: i.color ?? null,
    note: i.note ?? null,
  };
}

export type OrderDetailDTO = {
  id: string;
  publicNumber: string;
  status: OrderModel["status"];
  paymentStatus: OrderModel["paymentStatus"];
  createdAt: string;
  updatedAt: string;
  totals: {
    goodsSek: number;
    weightKg: number;
    serviceFeeSek: number;
    shippingSek: number;
    dutySek: number;
    totalSek: number;
    totalUsd: number;
    totalUah: number;
    sekToUah: number;
    sekToUsd: number;
    dutyRate: number;
  };
  shipping: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    npCity: string;
    npBranch: string;
    comment: string | null;
    links: string | null;
  };
  tracking: {
    trackingNumber: string | null;
    purchasedAt: string | null;
    shippedAt: string | null;
    deliveredAt: string | null;
  };
  items: OrderItemDTO[];
  events: OrderEventDTO[];
  returnRequest: any | null;
};

export function mapOrderDetail(order: OrderModel & { items: OrderItemModel[]; events: OrderEventModel[]; returnRequest: OrderReturnModel | null }): OrderDetailDTO {
  return {
    id: order.id,
    publicNumber: getPublicNumber(order),
    status: order.status,
    paymentStatus: order.paymentStatus,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    totals: {
      goodsSek: Number(order.goodsSek || 0),
      weightKg: Number(order.weightKg || 0),
      serviceFeeSek: Number(order.serviceFeeSek || 0),
      shippingSek: Number(order.shippingSek || 0),
      dutySek: Number(order.dutySek || 0),
      totalSek: Number(order.totalSek || 0),
      totalUsd: Number(order.totalUsd || 0),
      totalUah: Number(order.totalUah || 0),
      sekToUah: Number(order.sekToUah || 0),
      sekToUsd: Number(order.sekToUsd || 0),
      dutyRate: Number(order.dutyRate || 0),
    },
    shipping: {
      firstName: order.firstName,
      lastName: order.lastName,
      email: order.email,
      phone: order.phone,
      npCity: order.npCity,
      npBranch: order.npBranch,
      comment: order.comment ?? null,
      links: order.links ?? null,
    },
    tracking: {
      trackingNumber: order.trackingNumber ?? null,
      purchasedAt: order.purchasedAt ? order.purchasedAt.toISOString() : null,
      shippedAt: order.shippedAt ? order.shippedAt.toISOString() : null,
      deliveredAt: order.deliveredAt ? order.deliveredAt.toISOString() : null,
    },
    items: order.items.map(mapOrderItem),
    events: order.events
      .slice()
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((e) => mapOrderEvent(e as any)),
    returnRequest: order.returnRequest,
  };
}
