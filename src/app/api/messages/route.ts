import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { ok } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { getPublicNumber } from "@/lib/dto/orderDto";

// User "Messages" feed: latest OrderEvents across user's orders
export const GET = withErrorHandler(async () => {
  const user = await requireUser();

  const events = await prisma.orderEvent.findMany({
    where: { order: { userId: user.id } },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      order: {
        select: {
          id: true,
          orderNo: true,
          status: true,
          createdAt: true,
        },
      },
    },
  });

  const normalized = events.map((e) => ({
    ...e,
    createdAt: e.createdAt.toISOString(),
    order: e.order
      ? {
          id: e.order.id,
          publicNumber: getPublicNumber(e.order),
          status: e.order.status,
          createdAt: e.order.createdAt.toISOString(),
        }
      : null,
  }));

  return ok({ events: normalized });
});
