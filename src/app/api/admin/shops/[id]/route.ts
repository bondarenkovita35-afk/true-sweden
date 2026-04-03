import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { ok } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { logAdminAction } from "@/lib/adminLog";
import { z } from "zod";

const PatchSchema = z.object({
  name: z.string().min(1).optional(),
  url: z.string().url().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
}).strict();

export const PATCH = withErrorHandler(async (req: Request, ctx: { params: { id: string } }) => {
  const admin = await requireAdmin();
  const bodyRaw = await req.json().catch(() => ({}));
  const body = PatchSchema.parse(bodyRaw);

  const shop = await prisma.shop.update({ where: { id: ctx.params.id }, data: body });

  await logAdminAction({ adminId: admin.id, action: "SHOP_UPDATE", entity: "Shop", entityId: shop.id, meta: { keys: Object.keys(body) } });

  return ok({ shop });
});

export const DELETE = withErrorHandler(async (_req: Request, ctx: { params: { id: string } }) => {
  const admin = await requireAdmin();
  await prisma.shop.delete({ where: { id: ctx.params.id } });

  await logAdminAction({ adminId: admin.id, action: "SHOP_DELETE", entity: "Shop", entityId: ctx.params.id });

  return ok({ ok: true });
});
