import { prisma } from "../../../../lib/prisma";
import { requireAdmin } from "../../../../lib/guards";
import { ok } from "../../../../lib/api/http";
import { withErrorHandler } from "../../../../lib/api/withErrorHandler";

const MAX_TAKE = 200;

export const GET = withErrorHandler(async (req: Request) => {
  await requireAdmin();

  const { searchParams } = new URL(req.url);

  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const status = (searchParams.get("status") || "").trim() as any;
  const paymentStatus = (searchParams.get("paymentStatus") || "").trim() as any;

  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = Math.min(MAX_TAKE, Math.max(10, Number(searchParams.get("pageSize") || "30")));
  const skip = (page - 1) * pageSize;

  const where: any = {};

  if (q) {
    where.OR = [
      { id: { contains: q } },
      { email: { contains: q } },
      { firstName: { contains: q } },
      { lastName: { contains: q } },
      { phone: { contains: q } },
      { trackingNumber: { contains: q } },
    ];
  }

  if (status) where.status = status;
  if (paymentStatus) where.paymentStatus = paymentStatus;

  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }

  const [total, items] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      include: {
        user: { select: { id: true, email: true } },
        returnRequest: true,
      },
    }),
  ]);

  // ВАЖНО: тут НЕ “обрезаем” profitSek и links, иначе аналитика будет 0
  const orders = items.map((o: any) => ({
    id: o.id,
    status: o.status,
    paymentStatus: o.paymentStatus,

    firstName: o.firstName,
    lastName: o.lastName,
    email: o.email,
    phone: o.phone,

    npCity: o.npCity,
    npBranch: o.npBranch,
    trackingNumber: o.trackingNumber,

    links: o.links, // ✅ для “топ магазинов”

    totalSek: o.totalSek,
    totalUsd: o.totalUsd,

    profitSek: o.profitSek, // ✅ для прибыли в аналитике

    // (не обязательно, но полезно видеть в админке/проверке)
    purchaseGoodsSek: o.purchaseGoodsSek,
    purchaseShippingSek: o.purchaseShippingSek,
    purchaseDutySek: o.purchaseDutySek,
    extraFeesSek: o.extraFeesSek,

    createdAt: o.createdAt.toISOString(),
  }));

  return ok({ total, page, pageSize, orders });
});