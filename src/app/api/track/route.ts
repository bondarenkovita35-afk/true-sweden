import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";

// POST /api/track
// body: { type: "VISIT"|"CLICK", key: string }
export const POST = withErrorHandler(async (req: Request) => {
  const body = await req.json().catch(() => ({}));
  const type = String((body as any)?.type || "").toUpperCase();
  const key = String((body as any)?.key || "").slice(0, 200);

  if (!type || !key) {
    return fail("invalid", 400, "type/key required");
  }

  const day = new Date();
  day.setHours(0, 0, 0, 0);

  if (type === "VISIT") {
    await prisma.visitDay.upsert({
      where: { date: day },
      update: { count: { increment: 1 } },
      create: { date: day, count: 1 },
    });
  }

  await prisma.metricEventDay.upsert({
    where: { day_type_key: { day, type, key } },
    update: { count: { increment: 1 } },
    create: { day, type, key, count: 1 },
  });

  return ok({ ok: true });
});
