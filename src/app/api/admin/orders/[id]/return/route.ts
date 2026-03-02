import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { ok, fail } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { isSmtpConfigured, sendMail } from "@/lib/mailer";
import { renderEmail } from "@/lib/emailTemplates";
import { logAdminAction } from "@/lib/adminLog";
import { z } from "zod";

type Ctx = { params: { id: string } };

const PatchSchema = z.object({
  status: z.enum(["REQUESTED","APPROVED","LABEL_SENT","IN_TRANSIT","RECEIVED","REFUNDED","REJECTED","CANCELLED"]).optional(),
  feeEur: z.number().int().optional(),
  feePaid: z.boolean().optional(),
  reason: z.string().optional(),
  adminNote: z.string().optional(),
}).strict();

function returnStatusUa(s: string) {
  const map: Record<string, string> = {
    REQUESTED: "Запит на повернення",
    APPROVED: "Повернення підтверджено",
    LABEL_SENT: "Етикетка/інструкція відправлена",
    IN_TRANSIT: "В дорозі",
    RECEIVED: "Отримано нами",
    REFUNDED: "Повернення коштів виконано",
    REJECTED: "Відхилено",
    CANCELLED: "Скасовано",
  };
  return map[s] || s;
}

export const PATCH = withErrorHandler(async (req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  const id = String(ctx.params.id || "");

  const order = await prisma.order.findUnique({
    where: { id },
    include: { returnRequest: true },
  });
  if (!order) return fail("not_found", 404);

  const bodyRaw = await req.json().catch(() => ({}));
  const body = PatchSchema.parse(bodyRaw);

  const rr = await prisma.orderReturn.upsert({
    where: { orderId: id },
    create: { orderId: id, status: body.status ?? "REQUESTED", feeEur: body.feeEur ?? 20, feePaid: body.feePaid ?? false, reason: body.reason, adminNote: body.adminNote },
    update: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.feeEur !== undefined ? { feeEur: body.feeEur } : {}),
      ...(body.feePaid !== undefined ? { feePaid: body.feePaid } : {}),
      ...(body.reason !== undefined ? { reason: body.reason } : {}),
      ...(body.adminNote !== undefined ? { adminNote: body.adminNote } : {}),
    },
  });

  await logAdminAction({
    adminId: admin.id,
    action: "RETURN_UPDATE",
    entity: "OrderReturn",
    entityId: rr.id,
    meta: { orderId: id, changes: Object.keys(body) },
  });

  // Email user (optional)
  if (isSmtpConfigured() && body.status) {
    const subject = `True Sweden — Повернення для замовлення #${order.orderNo}: ${returnStatusUa(body.status)}`;
    const html = renderEmail({
      title: `Повернення для замовлення #${order.orderNo}: ${returnStatusUa(body.status)}`,
      preheader: `Статус повернення: ${returnStatusUa(body.status)}`,
      intro: `Ми оновили статус повернення для вашого замовлення.`,
      lines: [
        `Замовлення: #${order.orderNo}`,
        `Статус: ${returnStatusUa(body.status)}`,
        `Комісія (EUR): ${rr.feeEur ?? 0}`,
        `Комісія сплачена: ${rr.feePaid ? "Так" : "Ні"}`,
      ],
      footer: "True Sweden • Premium shopping service",
    });

    await sendMail({ to: order.email, subject, html });
  }

  return ok({ returnRequest: rr });
});
