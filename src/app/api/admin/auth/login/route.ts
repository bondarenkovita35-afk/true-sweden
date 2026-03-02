import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { signToken, ADMIN_COOKIE } from "@/lib/auth";
import { isSmtpConfigured } from "@/lib/mailer";
import { getClientIp, rateLimit } from "@/lib/rateLimit";
import { z } from "zod";
import { ok, fail } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";

const AdminLoginSchema = z.object({
  email: z.string().email().transform((v) => v.trim().toLowerCase()),
  password: z.string().min(1),
}).strict();

/**
 * Admin login: creates separate HttpOnly cookie "admin_token".
 * User must have role ADMIN or SUPERADMIN.
 */
export const POST = withErrorHandler(async (req: Request) => {
  const ip = getClientIp(req);
  const rl = rateLimit({ key: `admin_login:${ip}`, limit: 8, windowMs: 10 * 60 * 1000 });
  if (!rl.ok) {
    return fail("rate_limited", 429, undefined, { retryAfterSec: rl.retryAfterSec }, { headers: { "Retry-After": String(rl.retryAfterSec) } });
  }

  const bodyRaw = await req.json().catch(() => ({}));
  const { email, password } = AdminLoginSchema.parse(bodyRaw);

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return fail("invalid_credentials", 401);

  if (user.role !== "ADMIN" && user.role !== "SUPERADMIN") return fail("not_admin", 403);

  if (user.isBlocked) return fail("forbidden", 403, "User is blocked");

  // If email verification is enabled (SMTP configured), require verification.
  if (isSmtpConfigured() && !user.emailVerifiedAt) {
    return fail("email_not_verified", 403);
  }

  const okPass = await bcrypt.compare(password, user.password);
  if (!okPass) return fail("invalid_credentials", 401);

    const sessionToken = crypto.randomBytes(24).toString("hex");
  await prisma.user.update({ where: { id: user.id }, data: { sessionToken, sessionUpdatedAt: new Date() } });

  const token = signToken({ userId: user.id, sessionToken, sessionVersion: user.sessionVersion });

  const res = ok({
    admin: { id: user.id, email: user.email, role: user.role, firstName: user.firstName, lastName: user.lastName },
  });

  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
});
