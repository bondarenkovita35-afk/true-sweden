import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { ok } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";

export const GET = withErrorHandler(async () => {
  const user = await requireUser();

  const jobs = await prisma.tryOnJob.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const dto = jobs.map((j: (typeof jobs)[number]) => ({
    ...j,
    createdAt: j.createdAt.toISOString(),
    updatedAt: j.updatedAt.toISOString(),
  }));

  return ok({ jobs: dto });
});