import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { fail, ok } from "@/lib/api/http";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";

export const GET = withErrorHandler(async (_req, { params }) => {
  const user = await requireUser();
  const job = await prisma.tryOnJob.findUnique({
    where: { id: params.id },
  });

  if (!job || job.userId !== user.id) {
    return fail("not_found", 404, "Job not found");
  }

  return ok({
    status: job.status,
    resultImageUrl: job.resultImage,
    error: job.error,
  });
});