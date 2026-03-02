import { prisma } from "../../../../lib/prisma";
import { requireAdmin } from "../../../../lib/guards";
import { ok } from "../../../../lib/api/http";
import { withErrorHandler } from "../../../../lib/api/withErrorHandler";

export const GET = withErrorHandler(async (req: Request) => {
  await requireAdmin();

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const role = (searchParams.get("role") || "").trim();

  const where: any = {};
  if (q) {
    where.OR = [
      { email: { contains: q } },
      { firstName: { contains: q } },
      { lastName: { contains: q } },
      { phone: { contains: q } },
    ];
  }
  if (role) where.role = role;

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      email: true,
      role: true,
      isBlocked: true,
      firstName: true,
      lastName: true,
      phone: true,
      createdAt: true,
      emailVerifiedAt: true,
      aiCredits: { select: { credits: true } },
    },
  });

  return ok({
    users: users.map((u: any) => ({
      ...u,
      aiCredits: u.aiCredits?.credits ?? 0,
      createdAt: u.createdAt.toISOString(),
      emailVerifiedAt: u.emailVerifiedAt ? u.emailVerifiedAt.toISOString() : null,
    })),
  });
});
