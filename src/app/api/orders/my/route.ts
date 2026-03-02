import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { ok } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { mapOrderEvent, mapOrderSummary } from "@/lib/dto/orderDto";

export const GET = withErrorHandler(async () => {
  const user = await requireUser();

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      orderNo: true,
      status: true,
      paymentStatus: true,
      totalSek: true,
      totalUsd: true,
      dutySek: true,
      weightKg: true,
      npBranch: true,
      createdAt: true,

      trackingNumber: true,
      shippedAt: true,
      deliveredAt: true,

      events: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          type: true,
          message: true,
          createdAt: true,
          actorId: true,
          actorEmail: true,
        },
      },

      returnRequest: {
        select: {
          id: true,
          status: true,
        },
      },
    },
  });

  const dto = orders.map((o) => ({
    ...mapOrderSummary(o as any),
    events: o.events.map((e) => mapOrderEvent(e as any)),
  }));

  return ok({ orders: dto });
});
