import { prisma } from "../../../../lib/prisma";
import { getUserIdFromCookie } from "../../../../lib/auth";
import { ok, fail } from "../../../../lib/api/http";
import { withErrorHandler } from "../../../../lib/api/withErrorHandler";

export const GET = withErrorHandler(async () => {
  const userId = getUserIdFromCookie();
  if (!userId) return fail("not_authenticated", 401);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      firstName: true,
      lastName: true,
      phone: true,
      createdAt: true,
      emailVerifiedAt: true,
      isBlocked: true,
    },
  });

  if (!user) return fail("user_not_found", 404);
  if (user.isBlocked) return fail("forbidden", 403, "User is blocked");

  return ok({ user });
});
