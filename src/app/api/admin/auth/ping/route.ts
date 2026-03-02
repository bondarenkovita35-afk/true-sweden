import { requireAdmin } from "@/lib/guards";
import { ok } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";

export const GET = withErrorHandler(async () => {
  const admin = await requireAdmin();
  return ok({ ok: true, admin: { id: admin.id, email: admin.email, role: admin.role } });
});
