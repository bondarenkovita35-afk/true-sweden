import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { ok } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { getPublicNumber } from "@/lib/dto/orderDto";

export const GET = withErrorHandler(async () => {
  await requireAdmin();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [ordersTotal, ordersToday, pending, paid, usersTotal, revenueAgg, recentRaw] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { createdAt: { gte: today } } }),
    prisma.order.count({ where: { status: "PROCESSING" } }),
    prisma.order.count({ where: { paymentStatus: "PAID" } }),
    prisma.user.count(),
    prisma.order.aggregate({ _sum: { totalSek: true, totalUsd: true, profitSek: true } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        orderNo: true,
        createdAt: true,
        status: true,
        paymentStatus: true,
        totalSek: true,
        totalUsd: true,
        firstName: true,
        lastName: true,
        email: true,
      },
    }),
  ] as const);

  const stats = {
    ordersTotal,
    ordersToday,
    pending,
    paid,
    usersTotal,
    revenueSek: revenueAgg._sum.totalSek || 0,
    revenueUsd: revenueAgg._sum.totalUsd || 0,
    profitSek: revenueAgg._sum.profitSek || 0,
  };

  type RecentRow = (typeof recentRaw)[number];

  const recent = recentRaw.map((o: RecentRow) => ({
    id: o.id,
    publicNumber: getPublicNumber(o as any),
    createdAt: o.createdAt.toISOString(),
    status: o.status,
    paymentStatus: o.paymentStatus,
    totalSek: Number(o.totalSek || 0),
    totalUsd: Number(o.totalUsd || 0),
    firstName: o.firstName,
    lastName: o.lastName,
    email: o.email,
  }));

  return ok({ stats, recent });
});