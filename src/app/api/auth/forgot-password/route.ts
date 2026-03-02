import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { makeToken } from "../../../../lib/tokens";
import { isSmtpConfigured } from "../../../../lib/mailer";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { getClientIp, rateLimit } from "@/lib/rateLimit";
import { enqueueEmail } from "@/lib/email/queue";
import { resetPasswordTemplate } from "@/lib/email/templates";

export const POST = withErrorHandler(async (req: Request) => {
  // Rate limit to reduce abuse (always return 200 to avoid email enumeration)
  const ip = getClientIp(req);
  const rl = rateLimit({ key: `forgot:${ip}`, limit: 8, windowMs: 10 * 60 * 1000 });
  if (!rl.ok) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const body = await req.json().catch(() => ({}));
  const email = String((body as any).email || "").trim().toLowerCase();

  // Always return 200 to not leak whether email exists.
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  if (!isSmtpConfigured()) {
    return NextResponse.json({ ok: true, skipped: "smtp_not_configured" }, { status: 200 });
  }

  const { token, tokenHash, expiresAt } = makeToken(1); // 1h

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  const appUrl = process.env.APP_URL || "http://localhost:3000";
  const link = `${appUrl}/reset-password?token=${token}&email=${encodeURIComponent(email)}`;

  const subject = "Відновлення пароля — True Sweden";
  const html = resetPasswordTemplate({ name: user.firstName || "Customer", resetUrl: link });
  await enqueueEmail({ to: email, subject, html });

  return NextResponse.json({ ok: true }, { status: 200 });
});
