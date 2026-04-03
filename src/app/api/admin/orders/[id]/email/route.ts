import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { ok, fail } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { enqueueEmail } from "@/lib/email/queue";
import { z } from "zod";
import { getPublicNumber } from "@/lib/dto/orderDto";

type Params = { params: { id: string } };

const BodySchema = z
  .object({
    subject: z.string().min(1).max(200).transform((v) => v.trim()),
    message: z.string().min(1).max(5000).transform((v) => v.trim()),
  })
  .strict();

export const POST = withErrorHandler(async (req: Request, { params }: Params) => {
  const admin = await requireAdmin();
  const id = String(params?.id || "");
  if (!id) return fail("bad_request", 400);

  const bodyRaw = await req.json().catch(() => ({}));
  const body = BodySchema.parse(bodyRaw);

  const order = await prisma.order.findUnique({
    where: { id },
    select: { id: true, orderNo: true, email: true, firstName: true, lastName: true },
  });
  if (!order) return fail("not_found", 404);

  const publicNo = getPublicNumber(order as any);
  const subject = body.subject;
  const html = `
    <div style="font-family:Arial, sans-serif; line-height:1.7">
      <div style="opacity:.85">True Sweden · Order #${publicNo}</div>
      <h2 style="margin:8px 0 14px">${escapeHtml(subject)}</h2>
      <div style="white-space:pre-wrap">${escapeHtml(body.message)}</div>
      <hr style="margin:18px 0" />
      <div style="font-size:12px; opacity:.75">Якщо вам потрібна допомога — відповідайте на цей лист.</div>
    </div>
  `;

  await enqueueEmail({ to: order.email, subject, html });

  await prisma.orderEvent.create({
    data: {
      orderId: order.id,
      actorId: admin.id,
      actorEmail: admin.email,
      type: "NOTE",
      message: `Email sent: ${subject}`,
    },
  });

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
