import { redirect } from "next/navigation";
import { prisma } from "../lib/prisma";
import { getAdminIdFromCookie } from "../lib/auth";

/**
 * Server-side guard for /admin pages.
 * - checks admin session cookie (admin_token)
 * - verifies that user exists and has role ADMIN
 * - otherwise redirects to /admin-login
 */
export async function requireAdmin() {
  const userId = getAdminIdFromCookie();
  if (!userId) redirect("/admin-login");

  const me = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true, firstName: true, lastName: true },
  });

  if (!me || me.role !== "ADMIN") redirect("/admin-login");
  return me;
}
