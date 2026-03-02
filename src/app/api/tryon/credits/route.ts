import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { ok } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";

export const GET = withErrorHandler(async () => {
  const user = await requireUser();
  const row = await prisma.userAiCredits.upsert({
    where: { userId: user.id },
    create: { userId: user.id, credits: 0 },
    update: {},
  });
  return ok({ credits: row.credits });
});
