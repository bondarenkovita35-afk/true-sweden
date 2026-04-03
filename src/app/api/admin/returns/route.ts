import { prisma } from "../../../../lib/prisma";
import { requireAdmin } from "../../../../lib/guards";
import { ok } from "../../../../lib/api/http";
import { withErrorHandler } from "../../../../lib/api/withErrorHandler";

export const GET = withErrorHandler(async (req: Request) => {
  await requireAdmin();

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "ALL";
  const take = Math.min(parseInt(searchParams.get("take") || "200", 10) || 200, 500);

  const where: any = {};
  if (status !== "ALL") where.status = status;

  const rows = await prisma.orderReturn.findMany({
    where,
    take,
    orderBy: { createdAt: "desc" },
    include: {
      order: {
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      },
    },
  });

  return ok({ rows });
});
