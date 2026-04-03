import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { ok, fail, ApiError } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { logAdminAction } from "@/lib/adminLog";
import { z } from "zod";

const PatchSchema = z.object({
  role: z.enum(["USER","ADMIN","SUPERADMIN"]).optional(),
  isBlocked: z.boolean().optional(),
  aiCredits: z.number().int().min(0).max(100000).optional(),
}).strict();

export const PATCH = withErrorHandler(async (req: Request, ctx: { params: { id: string } }) => {
  const admin = await requireAdmin();
  const bodyRaw = await req.json().catch(() => ({}));
  const body = PatchSchema.parse(bodyRaw);

  if (ctx.params.id === admin.id && body.isBlocked === true) {
    throw new ApiError("cannot_block_self", 400);
  }

  // Prevent downgrading the last remaining admin
  if (body.role === "USER") {
    const target = await prisma.user.findUnique({ where: { id: ctx.params.id }, select: { id: true, role: true } });
    if (target && (target.role === "ADMIN" || target.role === "SUPERADMIN")) {
      const otherAdmins = await prisma.user.count({
        where: { id: { not: target.id }, role: { in: ["ADMIN", "SUPERADMIN"] }, isBlocked: false },
      });
      if (otherAdmins === 0) {
        throw new ApiError("last_admin", 400, "Cannot downgrade the last admin");
      }
    }
  }


  // Prevent blocking the last remaining admin
  if (body.isBlocked === true) {
    const target = await prisma.user.findUnique({ where: { id: ctx.params.id }, select: { id: true, role: true, isBlocked: true } });
    if (target && !target.isBlocked && (target.role === "ADMIN" || target.role === "SUPERADMIN")) {
      const otherAdmins = await prisma.user.count({
        where: { id: { not: target.id }, role: { in: ["ADMIN", "SUPERADMIN"] }, isBlocked: false },
      });
      if (otherAdmins === 0) {
        throw new ApiError("last_admin", 400, "Cannot block the last admin");
      }
    }
  }



  const data: any = {};
  if (body.role) data.role = body.role;
  if (body.isBlocked !== undefined) data.isBlocked = Boolean(body.isBlocked);

  if (body.aiCredits !== undefined) {
    await prisma.userAiCredits.upsert({
      where: { userId: ctx.params.id },
      create: { userId: ctx.params.id, credits: body.aiCredits },
      update: { credits: body.aiCredits },
    });
  }

  const user = await prisma.user.update({
    where: { id: ctx.params.id },
    data,
    select: { id: true, email: true, role: true, isBlocked: true, firstName: true, lastName: true, aiCredits: { select: { credits: true } } },
  });

  await logAdminAction({
    adminId: admin.id,
    action: "USER_UPDATE",
    entity: "User",
    entityId: user.id,
    meta: { changes: [...Object.keys(data), ...(body.aiCredits !== undefined ? ["aiCredits"] : [])] },
  });

  return ok({
    user: {
      ...user,
      aiCredits: user.aiCredits?.credits ?? 0,
    },
  });
});
