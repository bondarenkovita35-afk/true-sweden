import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { fail, ok } from "@/lib/api/http";
import { z } from "zod";
import type { Prisma } from "@prisma/client";

const Body = z.object({ action: z.enum(["APPROVE", "DECLINE"]) });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const admin = await requireAdmin();
  const bodyRaw = await req.json().catch(() => ({}));
  const { action } = Body.parse(bodyRaw);

  const topup = await prisma.aiCreditTopUpRequest.findUnique({ where: { id: params.id } });
  if (!topup) return fail("not_found", 404);
  if (topup.status !== "PENDING") return fail("already_processed", 409, "Request already processed");

  if (action === "DECLINE") {
    await prisma.aiCreditTopUpRequest.update({
      where: { id: topup.id },
      data: {
        status: "REJECTED",
        processedAt: new Date(),
      },
    });
    return ok({ ok: true });
  }

  // APPROVE: add credits to user
  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.userAiCredits.upsert({
      where: { userId: topup.userId },
      update: { credits: { increment: topup.credits } },
      create: { userId: topup.userId, credits: topup.credits },
    });

    await tx.aiCreditTopUpRequest.update({
      where: { id: topup.id },
      data: {
        status: "APPROVED",
        processedAt: new Date(),
      },
    });
  });

  return ok({ ok: true });
}
