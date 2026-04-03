import { prisma } from "../../../../lib/prisma";
import { requireAdmin } from "../../../../lib/guards";
import { ok } from "../../../../lib/api/http";
import { withErrorHandler } from "../../../../lib/api/withErrorHandler";
import { logAdminAction } from "../../../../lib/adminLog";
import { z } from "zod";

const SettingsSchema = z.object({
  siteName: z.string().min(1).optional(),
  contactEmail: z.string().email().optional(),
  serviceFeeSek: z.number().optional(),
  defaultDutyRate: z.number().optional(),
  defaultSekToUsd: z.number().optional(),
  defaultSekToUah: z.number().optional(),
}).strict();

export const GET = withErrorHandler(async () => {
  await requireAdmin();
  // Avoid rare race conditions where concurrent first access can trigger a unique constraint.
  let settings = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  if (!settings) {
    try {
      settings = await prisma.siteSettings.create({ data: { id: 1 } });
    } catch (e: any) {
      // If another request created it first, just fetch it.
      settings = await prisma.siteSettings.findUnique({ where: { id: 1 } });
    }
  }
  return ok({ settings });
});

export const PATCH = withErrorHandler(async (req: Request) => {
  const admin = await requireAdmin();
  const bodyRaw = await req.json().catch(() => ({}));
  const body = SettingsSchema.parse(bodyRaw);

  // Prefer update for simplicity; create only if missing.
  let settings = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  if (settings) {
    settings = await prisma.siteSettings.update({ where: { id: 1 }, data: { ...body } });
  } else {
    try {
      settings = await prisma.siteSettings.create({ data: { id: 1, ...body } as any });
    } catch {
      // If created concurrently, update.
      settings = await prisma.siteSettings.update({ where: { id: 1 }, data: { ...body } });
    }
  }

  await logAdminAction({
    adminId: admin.id,
    action: "SETTINGS_UPDATE",
    entity: "SiteSettings",
    entityId: "1",
    meta: { keys: Object.keys(body) },
  });

  return ok({ settings });
});
