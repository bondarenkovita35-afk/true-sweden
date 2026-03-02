import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { verifyToken } from "../../../../lib/tokens";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { getClientIp, rateLimit } from "@/lib/rateLimit";
import { isSmtpConfigured } from "@/lib/mailer";
import { enqueueEmail } from "@/lib/email/queue";
import { passwordChangedTemplate } from "@/lib/email/templates";

export const POST = withErrorHandler(async (req: Request) => {
  const ip = getClientIp(req);
  const rl = rateLimit({ key: `reset:${ip}`, limit: 8, windowMs: 10 * 60 * 1000 });
  if (!rl.ok) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } });
  }

  const body = await req.json().catch(() => ({}));
  const email = String((body as any).email || "").trim().toLowerCase();
  const token = String((body as any).token || "").trim();
  const password = String((body as any).password || "");

  if (!email || !token || password.length < 6) {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });

  const record = await prisma.passwordResetToken.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  if (!record) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  if (record.expiresAt < new Date()) return NextResponse.json({ ok: false, error: "expired" }, { status: 400 });

  const okToken = verifyToken(token, record.tokenHash);
  if (!okToken) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });

  const hash = await bcrypt.hash(password, 10);
  await prisma.user.update({ where: { id: user.id }, data: { password: hash } });

  // Invalidate all reset tokens for this user
  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });

  // Optional: notify user that password was changed
  if (isSmtpConfigured()) {
    const subject = "True Sweden — пароль змінено";
    const html = passwordChangedTemplate({ name: user.firstName || "Customer" });
    await enqueueEmail({ to: user.email, subject, html });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
});
