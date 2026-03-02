import { prisma } from "../../../../lib/prisma";
import { requireAdmin } from "../../../../lib/guards";
import { ok } from "../../../../lib/api/http";
import { withErrorHandler } from "../../../../lib/api/withErrorHandler";
import { logAdminAction } from "../../../../lib/adminLog";
import { z } from "zod";

const CreateSchema = z.object({
  name: z.string().min(1),
  url: z.string().url(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
}).strict();

export const GET = withErrorHandler(async () => {
  await requireAdmin();
  const shops = await prisma.shop.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return ok({ shops });
});

export const POST = withErrorHandler(async (req: Request) => {
  const admin = await requireAdmin();
  const bodyRaw = await req.json().catch(() => ({}));
  const body = CreateSchema.parse(bodyRaw);

  const shop = await prisma.shop.create({
    data: {
      name: body.name,
      url: body.url,
      isActive: body.isActive ?? true,
      sortOrder: body.sortOrder ?? 0,
    },
  });

  await logAdminAction({ adminId: admin.id, action: "SHOP_CREATE", entity: "Shop", entityId: shop.id });

  return ok({ shop });
});
