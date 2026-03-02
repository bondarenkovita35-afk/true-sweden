import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "../../../../lib/prisma";
import { signToken, USER_COOKIE } from "../../../../lib/auth";
import { makeToken } from "../../../../lib/tokens";
import { isSmtpConfigured } from "../../../../lib/mailer";
import { getClientIp, rateLimit } from "../../../../lib/rateLimit";
import { z } from "zod";
import { ok, fail } from "../../../../lib/api/http";
import { withErrorHandler } from "../../../../lib/api/withErrorHandler";
import { enqueueEmail } from "@/lib/email/queue";
import { verifyEmailTemplate } from "@/lib/email/templates";

// Registration UX may only ask for email+password at MVP stage.
// Make names optional to avoid breaking the UI and allow progressive profiling.
const RegisterSchema = z
  .object({
    email: z.string().email().transform((v) => v.trim().toLowerCase()),
    password: z.string().min(6),
    firstName: z.string().optional().default("").transform((v) => String(v || "").trim()),
    lastName: z.string().optional().default("").transform((v) => String(v || "").trim()),
    phone: z.string().optional().default("").transform((v) => String(v || "").trim()),
  })
  .passthrough();

export const POST = withErrorHandler(async (req: Request) => {
  const ip = getClientIp(req);
  const rl = rateLimit({ key: `user_register:${ip}`, limit: 6, windowMs: 10 * 60 * 1000 });
  if (!rl.ok) {
    return fail("rate_limited", 429, undefined, { retryAfterSec: rl.retryAfterSec }, { headers: { "Retry-After": String(rl.retryAfterSec) } });
  }

  const bodyRaw = await req.json().catch(() => ({}));
  const { email, password, firstName, lastName, phone } = RegisterSchema.parse(bodyRaw);

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return fail("user_already_exists", 409);

  const hash = await bcrypt.hash(password, 10);

  let emailVerifyTokenHash: string | null = null;
  let emailVerifyExpiresAt: Date | null = null;

  if (isSmtpConfigured()) {
    const { token, tokenHash, expiresAt } = makeToken();
    emailVerifyTokenHash = tokenHash;
    emailVerifyExpiresAt = expiresAt;

    const appUrl = process.env.APP_URL || "http://localhost:3000";
    const verifyUrl = `${appUrl}/verify-email?token=${token}&email=${encodeURIComponent(email)}`;
    const subject = "True Sweden — підтвердження email";
    const html = verifyEmailTemplate({ name: firstName || "Customer", verifyUrl });
    await enqueueEmail({ to: email, subject, html });
  }

  const user = await prisma.user.create({
    data: {
      email,
      password: hash,
      firstName,
      lastName,
      phone,
      ...(emailVerifyTokenHash ? { emailVerifyTokenHash, emailVerifyExpiresAt } : {}),
    },
    select: { id: true, email: true, role: true, firstName: true, lastName: true, phone: true, emailVerifiedAt: true },
  });

  // If SMTP isn't configured, auto-verify.
  if (!isSmtpConfigured()) {
    await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
  }

  // Create user session
  const sessionToken = crypto.randomBytes(24).toString("hex");
  await prisma.user.update({ where: { id: user.id }, data: { sessionToken, sessionUpdatedAt: new Date() } });

  const token = signToken({ userId: user.id, sessionToken, sessionVersion: 1 });
  const res = ok({ user });
  res.cookies.set(USER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
});
