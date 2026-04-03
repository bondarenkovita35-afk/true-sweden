import { prisma } from "./prisma";

export async function logAdminAction(params: {
  adminId: string;
  action: string;
  entity: string;
  entityId?: string | null;
  meta?: any;
}) {
  try {
    await prisma.adminLog.create({
      data: {
        adminId: params.adminId,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId ?? null,
        meta: params.meta ?? null,
      },
    });
  } catch {
    // Don't break business flow if logging fails.
  }
}
