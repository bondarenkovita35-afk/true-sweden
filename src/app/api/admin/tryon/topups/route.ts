import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { ok } from "@/lib/api/http";

export async function GET(req: Request) {
  await requireAdmin();
  const url = new URL(req.url);
  const status = (url.searchParams.get("status") || "PENDING").toUpperCase();

  const rows = await prisma.aiCreditTopUpRequest.findMany({
    where: { status: status as any },
    orderBy: { createdAt: "desc" },
    include: { user: { select: { id: true, email: true } } },
    take: 100,
  });

  return ok({
    requests: rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userEmail: r.user.email,
      credits: r.credits,
      pack: r.pack,
      status: r.status,
      createdAt: r.createdAt,
      note: r.comment,
    })),
  });
}
