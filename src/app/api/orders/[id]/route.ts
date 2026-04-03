import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { ok, fail } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { mapOrderDetail } from "@/lib/dto/orderDto";

type Params = { params: { id: string } };

export const GET = withErrorHandler(async (_: Request, { params }: Params) => {
  const user = await requireUser();
  const id = String(params?.id || "");

  const order = await prisma.order.findFirst({
    where: { id, userId: user.id },
    include: {
      items: true,
      returnRequest: true,
      events: {
        orderBy: { createdAt: "desc" },
        take: 100,
      },
    },
  });

  if (!order) return fail("not_found", 404);

  return ok({ order: mapOrderDetail(order as any) });
});
