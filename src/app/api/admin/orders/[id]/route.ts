import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { ok, fail } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { enqueueEmail } from "@/lib/email/queue";
import { orderStatusUpdateTemplate } from "@/lib/email/templates";
import { logAdminAction } from "@/lib/adminLog";
import { z } from "zod";
// Admin endpoint: allow manual overrides (no strict status flow)

const PatchSchema = z.object({
  status: z.enum(["PROCESSING","AWAITING_PAYMENT","PAID","PURCHASED","SHIPPED","DELIVERED","CANCELLED"]).optional(),
  paymentStatus: z.enum(["UNPAID","PAID"]).optional(),
  purchasedAt: z.string().nullable().optional(),
  shippedAt: z.string().nullable().optional(),
  deliveredAt: z.string().nullable().optional(),
  trackingNumber: z.string().nullable().optional(),
  adminNote: z.string().nullable().optional(),
  purchaseGoodsSek: z.number().nullable().optional(),
  purchaseShippingSek: z.number().nullable().optional(),
  purchaseDutySek: z.number().nullable().optional(),
  extraFeesSek: z.number().nullable().optional(),
}).strict();

function statusLabelUa(s: string) {
  const map: Record<string, string> = {
    PROCESSING: "Обробляється",
    AWAITING_PAYMENT: "Очікує оплату",
    PAID: "Оплачено",
    PURCHASED: "Куплено",
    SHIPPED: "Відправлено",
    DELIVERED: "Доставлено",
    CANCELLED: "Скасовано",
  };
  return map[s] || s;
}

function parseDate(v: any): Date | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) return undefined;
  return d;
}

function calcProfitSek(o: {
  totalSek: number;
  purchaseGoodsSek: number | null;
  purchaseShippingSek: number | null;
  purchaseDutySek: number | null;
  extraFeesSek: number | null;
}): number | null {
  const costsRaw = [o.purchaseGoodsSek, o.purchaseShippingSek, o.purchaseDutySek, o.extraFeesSek];
  if (costsRaw.every((x) => x == null)) return null;
  const costs: number[] = costsRaw.map((x) => (typeof x === "number" ? x : 0));
  const costSum = costs.reduce((acc, x) => acc + x, 0);
  return Number((o.totalSek - costSum).toFixed(2));
}

export const GET = withErrorHandler(async (_req: Request, ctx: { params: { id: string } }) => {
  await requireAdmin();

  const order = await prisma.order.findUnique({
    where: { id: ctx.params.id },
    include: {
      items: true,
      returnRequest: true,
      user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true } },
    },
  });

  if (!order) {
    return fail("not_found", 404);
  }

  return ok({ order });
});

export const PATCH = withErrorHandler(async (req: Request, ctx: { params: { id: string } }) => {
  const admin = await requireAdmin();

  const bodyRaw = await req.json().catch(() => ({}));
  const body = PatchSchema.parse(bodyRaw);

  const existing = await prisma.order.findUnique({
    where: { id: ctx.params.id },
    select: {
      id: true,
      orderNo: true,
      status: true,
      paymentStatus: true,
      email: true,
      firstName: true,
      lastName: true,
      totalSek: true,
      purchaseGoodsSek: true,
      purchaseShippingSek: true,
      purchaseDutySek: true,
      extraFeesSek: true,
      trackingNumber: true,
      purchasedAt: true,
      shippedAt: true,
      deliveredAt: true,
    },
  });
  if (!existing) {
    return fail("not_found", 404);
  }

  const data: any = {};
  if (body.status) {
    // Admin can override status freely (support operations)
    data.status = body.status;
  }
  if (body.paymentStatus) data.paymentStatus = body.paymentStatus;

  // Auto-sync: paymentStatus=PAID -> status=PAID (if early)
  const nextPaymentStatus = body.paymentStatus || existing.paymentStatus;
  const nextStatus = body.status || existing.status;
  if (nextPaymentStatus === "PAID" && (nextStatus === "PROCESSING" || nextStatus === "AWAITING_PAYMENT")) {
    data.status = "PAID";
  }

  const purchasedAt = parseDate(body.purchasedAt);
  const shippedAt = parseDate(body.shippedAt);
  const deliveredAt = parseDate(body.deliveredAt);
  if (purchasedAt !== undefined) data.purchasedAt = purchasedAt;
  if (shippedAt !== undefined) data.shippedAt = shippedAt;
  if (deliveredAt !== undefined) data.deliveredAt = deliveredAt;

  // Auto-set dates by status transitions
  const now = new Date();
  const finalStatus = data.status || existing.status;
  if (finalStatus === "PURCHASED" && existing.purchasedAt == null && data.purchasedAt === undefined) data.purchasedAt = now;
  if (finalStatus === "SHIPPED" && existing.shippedAt == null && data.shippedAt === undefined) data.shippedAt = now;
  if (finalStatus === "DELIVERED" && existing.deliveredAt == null && data.deliveredAt === undefined) data.deliveredAt = now;

  if (body.trackingNumber !== undefined) data.trackingNumber = body.trackingNumber || null;
  if (body.adminNote !== undefined) data.adminNote = body.adminNote || null;

  for (const k of ["purchaseGoodsSek","purchaseShippingSek","purchaseDutySek","extraFeesSek"] as const) {
    if (body[k] !== undefined) data[k] = body[k] === null ? null : Number(body[k]);
  }

  // profit recalculation
  data.profitSek = calcProfitSek({
    totalSek: existing.totalSek,
    purchaseGoodsSek: (data.purchaseGoodsSek !== undefined ? data.purchaseGoodsSek : existing.purchaseGoodsSek) ?? null,
    purchaseShippingSek: (data.purchaseShippingSek !== undefined ? data.purchaseShippingSek : existing.purchaseShippingSek) ?? null,
    purchaseDutySek: (data.purchaseDutySek !== undefined ? data.purchaseDutySek : existing.purchaseDutySek) ?? null,
    extraFeesSek: (data.extraFeesSek !== undefined ? data.extraFeesSek : existing.extraFeesSek) ?? null,
  });

  const updated = await prisma.order.update({ where: { id: existing.id }, data });

  // audit log
  await logAdminAction({
    adminId: admin.id,
    action: "ORDER_UPDATE",
    entity: "Order",
    entityId: existing.id,
    meta: { changes: Object.keys(data) },
  });

  // Email about status change (queued, zero-cost). Will send immediately if SMTP is configured.
  if (body.status && body.status !== existing.status) {
    const subject = `True Sweden — Статус замовлення #${existing.orderNo}: ${statusLabelUa(body.status)}`;
    const html = orderStatusUpdateTemplate({
      name: existing.firstName || "Customer",
      orderNo: existing.orderNo,
      statusLabel: statusLabelUa(body.status),
      trackingNumber: updated.trackingNumber || "",
    });
    await enqueueEmail({ to: existing.email, subject, html });
  }

  return ok({ order: updated });
});
