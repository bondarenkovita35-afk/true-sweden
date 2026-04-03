import { z } from "zod";
import { prisma } from "../../../../lib/prisma";
import { makeToken } from "../../../../lib/tokens";
import { isSmtpConfigured } from "../../../../lib/mailer";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { getClientIp, rateLimit } from "@/lib/rateLimit";
import { ok } from "@/lib/api/http";
import { enqueueEmail } from "@/lib/email/queue";
import { verifyEmailTemplate } from "@/lib/email/templates";

const Schema = z
  .object({
    email: z.string().email().transform((v) => v.trim().toLowerCase()),
  })
  .strict();

export const POST = withErrorHandler(async (req: Request) => {
  const ip = getClientIp(req);
  const rl = rateLimit({ key: `resend_verify:${ip}`, limit: 6, windowMs: 10 * 60 * 1000 });
  if (!rl.ok) {
    return ok({ ok: true, rateLimited: true });
  }

  const bodyRaw = await req.json().catch(() => ({}));
  const { email } = Schema.parse(bodyRaw);

  // Always ok (avoid enumeration)
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return ok({ ok: true });
  if (user.emailVerifiedAt) return ok({ ok: true, already: true });

  if (!isSmtpConfigured()) {
    return ok({ ok: true, skipped: "smtp_not_configured" });
  }

  const { token, tokenHash, expiresAt } = makeToken(24);
  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerifyTokenHash: tokenHash, emailVerifyExpiresAt: expiresAt },
  });

  const appUrl = process.env.APP_URL || "http://localhost:3000";
  const verifyUrl = `${appUrl}/verify-email?token=${token}&email=${encodeURIComponent(email)}`;
  const subject = "True Sweden — підтвердження email";
  const html = verifyEmailTemplate({ name: user.firstName || "Customer", verifyUrl });

  await enqueueEmail({ to: email, subject, html });

  return ok({ ok: true });
});
