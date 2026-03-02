import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { ok, fail } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { isSmtpConfigured, sendMail } from "@/lib/mailer";
import { renderEmail } from "@/lib/emailTemplates";

type Ctx = { params: { id: string } };

export const POST = withErrorHandler(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const id = String(ctx.params.id || "");

  const body = await req.json().catch(() => ({}));
  const reason = String((body as any)?.reason || "").slice(0, 500);

  const order = await prisma.order.findFirst({ where: { id, userId: user.id } });
  if (!order) return fail("not_found", 404);

  const existing = await prisma.orderReturn.findUnique({ where: { orderId: id } });
  if (existing) return ok({ returnRequest: existing });

  const ret = await prisma.orderReturn.create({
    data: {
      orderId: id,
      status: "REQUESTED",
      feeEur: 20,
      feePaid: false,
      reason: reason || null,
    },
  });

  await prisma.orderEvent
    .create({
      data: {
        orderId: id,
        actorId: user.id,
        actorEmail: user.email,
        type: "RETURN",
        message: `Return requested by customer. Fee=${ret.feeEur}€`,
      },
    })
    .catch(() => null);

  if (isSmtpConfigured()) {
    const settings = await prisma.siteSettings.findUnique({ where: { id: 1 } }).catch(() => null);
    const to = settings?.contactEmail || process.env.ADMIN_EMAIL || null;
    if (to) {
      const subject = `True Sweden: запит на повернення (замовлення #${order.orderNo})`;
      const html = renderEmail({
        title: `Запит на повернення: #${order.orderNo}`,
        preheader: "Новий запит від клієнта",
        intro: "Новий запит на повернення.",
        lines: [
          `Замовлення: #${order.orderNo}`,
          `Клієнт: ${order.firstName} ${order.lastName} (${order.email})`,
          `Причина: ${reason || "—"}`,
        ],
      });
      sendMail(to, subject, html).catch(() => null);
    }
  }

  return ok({ returnRequest: ret });
});
