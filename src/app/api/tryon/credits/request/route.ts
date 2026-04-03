import { requireUser } from "@/lib/guards";
import { ok } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { enqueueEmail } from "@/lib/email/queue";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const BodySchema = z
  .object({
    pack: z.enum(["S10", "S30"]).or(z.string()).transform((v) => String(v)),
    txRef: z.string().optional().default("").transform((v) => String(v || "").trim()),
    comment: z.string().optional().default("").transform((v) => String(v || "").trim()),
  })
  .strict();

function adminNotifyEmail() {
  return process.env.ADMIN_NOTIFY_EMAIL || process.env.SMTP_USER || "";
}

/**
 * Customer clicks "I paid" after manual transfer for AI credits.
 * We ALWAYS store a durable DB request (so nothing breaks if SMTP is missing).
 * Email to admin is best-effort (queued if configured).
 */
export const POST = withErrorHandler(async (req: Request) => {
  const user = await requireUser();
  const bodyRaw = await req.json().catch(() => ({}));
  const body = BodySchema.parse(bodyRaw);

  const pack = body.pack === "S10" ? "S10" : body.pack === "S30" ? "S30" : "S10";
  const credits = pack === "S10" ? 10 : 30;
  const amountUsd = pack === "S10" ? 5 : 10;

  // Durable request in DB
  const reqRow = await prisma.aiCreditTopUpRequest.create({
    data: {
      userId: user.id,
      pack,
      credits,
      amountUsd,
      txRef: body.txRef || null,
      comment: body.comment || null,
    },
    select: { id: true },
  });

  // Best-effort email to admin/support
  const to = adminNotifyEmail();
  if (to) {
    const subject = `AI credits payment submitted — ${pack} (${credits} credits)`;
    const html = `
      <div style="font-family:Arial, sans-serif; line-height:1.6">
        <h2 style="margin:0 0 10px">AI credits payment submitted</h2>
        <div><b>User:</b> ${escapeHtml(user.email)}</div>
        <div><b>Pack:</b> ${pack}</div>
        <div><b>Credits:</b> ${credits}</div>
        <div><b>Amount:</b> $${amountUsd}</div>
        <div><b>Tx reference:</b> ${escapeHtml(body.txRef || "-")}</div>
        <div><b>Comment:</b> ${escapeHtml(body.comment || "-")}</div>
        <div><b>Request ID:</b> ${escapeHtml(reqRow.id)}</div>
        <hr/>
        <div>Approve in admin: <a href="${process.env.APP_URL || ""}/admin/users">Admin → Users</a> (add credits)</div>
      </div>
    `;

    enqueueEmail({ to, subject, html }).catch(() => undefined);
  }

  return ok({ ok: true, requestId: reqRow.id });
});

function escapeHtml(s: string) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
