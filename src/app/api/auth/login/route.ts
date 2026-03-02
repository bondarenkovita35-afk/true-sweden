import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "../../../../lib/prisma";
import { signToken, USER_COOKIE } from "../../../../lib/auth";
import { isSmtpConfigured } from "../../../../lib/mailer";
import { getClientIp, rateLimit } from "../../../../lib/rateLimit";
import { z } from "zod";
import { ok, fail } from "../../../../lib/api/http";
import { withErrorHandler } from "../../../../lib/api/withErrorHandler";

// Be tolerant to extra fields coming from UI (e.g., rememberMe, redirect, etc.)
const LoginSchema = z
  .object({
    email: z.string().email().transform((v) => v.trim().toLowerCase()),
    password: z.string().min(1),
  })
  .passthrough();

export const POST = withErrorHandler(async (req: Request) => {
  const ip = getClientIp(req);
  const rl = rateLimit({ key: `user_login:${ip}`, limit: 10, windowMs: 10 * 60 * 1000 });
  if (!rl.ok) {
    return fail("rate_limited", 429, undefined, { retryAfterSec: rl.retryAfterSec }, { headers: { "Retry-After": String(rl.retryAfterSec) } });
  }

  const bodyRaw = await req.json().catch(() => ({}));
  const { email, password } = LoginSchema.parse(bodyRaw);

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return fail("invalid_credentials", 401);

  if (user.isBlocked) return fail("forbidden", 403, "User is blocked");

  // Production switch: require verification only if explicitly enabled.
  // This avoids blocking local/dev or early launch while SMTP is being tuned.
  if (process.env.REQUIRE_EMAIL_VERIFICATION === "1" && isSmtpConfigured() && !user.emailVerifiedAt) {
    return fail("email_not_verified", 403);
  }

  const okPass = await bcrypt.compare(password, user.password);
  if (!okPass) return fail("invalid_credentials", 401);

    const sessionToken = crypto.randomBytes(24).toString("hex");
  await prisma.user.update({ where: { id: user.id }, data: { sessionToken, sessionUpdatedAt: new Date() } });

  const token = signToken({ userId: user.id, sessionToken, sessionVersion: user.sessionVersion });

  const res = ok({
    user: { id: user.id, email: user.email, role: user.role, firstName: user.firstName, lastName: user.lastName },
  });

  res.cookies.set(USER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
});
