import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { ok, fail } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { enqueueEmail } from "@/lib/email/queue";
import { z } from "zod";
import { getPublicNumber } from "@/lib/dto/orderDto";

type Params = { params: { id: string } };

const BodySchema = z
  .object({
    txRef: z.string().optional().default("").transform((v) => String(v || "").trim()),
    comment: z.string().optional().default("").transform((v) => String(v || "").trim()),
  })
  .strict();

function adminNotifyEmail() {
  return (
    process.env.ADMIN_NOTIFY_EMAIL ||
    process.env.SMTP_USER ||
    ""
  );
}

export const POST = withErrorHandler(async (req: Request, { params }: Params) => {
  const user = await requireUser();
  const id = String(params?.id || "");
  if (!id) return fail("bad_request", 400);

  const bodyRaw = await req.json().catch(() => ({}));
  const body = BodySchema.parse(bodyRaw);

  const order = await prisma.order.findFirst({
    where: { id, userId: user.id },
    select: {
      id: true,
      orderNo: true,
      email: true,
      firstName: true,
      lastName: true,
      totalSek: true,
      status: true,
      paymentStatus: true,
    },
  });
  if (!order) return fail("not_found", 404);

  // Create an event for user's cabinet/messages.
  await prisma.orderEvent.create({
    data: {
      orderId: order.id,
      actorId: user.id,
      actorEmail: user.email,
      type: "PAYMENT",
      message: `Клієнт повідомив про оплату${body.txRef ? ` (tx: ${body.txRef})` : ""}${body.comment ? ` — ${body.comment}` : ""}`,
    },
  });

  // Notify admin/support by email (best-effort).
  const to = adminNotifyEmail();
  if (to) {
    const publicNo = getPublicNumber(order as any);
    const subject = `Payment submitted — Order #${publicNo}`;
    const html = `
      <div style="font-family:Arial, sans-serif; line-height:1.6">
        <h2 style="margin:0 0 10px">Payment submitted</h2>
        <div><b>Order:</b> #${publicNo}</div>
        <div><b>Customer:</b> ${escapeHtml(order.firstName)} ${escapeHtml(order.lastName)} (${escapeHtml(order.email)})</div>
        <div><b>Total:</b> ${Number(order.totalSek || 0).toFixed(0)} SEK</div>
        <div><b>Tx reference:</b> ${escapeHtml(body.txRef || "-")}</div>
        <div><b>Comment:</b> ${escapeHtml(body.comment || "-")}</div>
        <hr/>
        <div>Open admin: <a href="${process.env.APP_URL || ""}/admin/orders/${order.id}">order details</a></div>
      </div>
    `;

    enqueueEmail({ to, subject, html }).catch(() => undefined);
  }

  return ok({ ok: true });
});

function escapeHtml(s: string) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
