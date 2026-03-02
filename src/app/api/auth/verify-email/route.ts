import crypto from "crypto";
import { z } from "zod";
import { prisma } from "../../../../lib/prisma";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { ok, fail } from "@/lib/api/http";

const Schema = z
  .object({
    token: z.string().min(10),
    email: z.string().email().transform((v) => v.trim().toLowerCase()),
  })
  .strict();

export const POST = withErrorHandler(async (req: Request) => {
  const bodyRaw = await req.json().catch(() => ({}));
  const { token, email } = Schema.parse(bodyRaw);

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return fail("not_found", 404);

  if (user.emailVerifiedAt) return ok({ ok: true, already: true });

  if (!user.emailVerifyTokenHash || !user.emailVerifyExpiresAt) {
    return fail("no_token", 400);
  }

  if (user.emailVerifyExpiresAt.getTime() < Date.now()) {
    return fail("expired", 400);
  }

  if (user.emailVerifyTokenHash !== tokenHash) {
    return fail("invalid_token", 400);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerifiedAt: new Date(),
      emailVerifyTokenHash: null,
      emailVerifyExpiresAt: null,
    },
  });

  return ok({ ok: true });
});
