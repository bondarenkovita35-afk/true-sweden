import { prisma } from "./prisma";
import { getUserPayloadFromCookie, getAdminPayloadFromCookie } from "./auth";
import { ApiError } from "./api/http";
import { adminSessionMaxMs } from "./env";

function assertSession(
  user: { sessionToken: string | null; sessionVersion: number },
  payload: { sessionToken?: string | null; sessionVersion?: number }
) {
  const tokenOk = (user.sessionToken ?? null) === (payload.sessionToken ?? null);
  const verOk = (payload.sessionVersion ?? 0) === user.sessionVersion;
  if (!tokenOk || !verOk) throw new ApiError("unauthorized", 401, "Session expired");
}

function assertAdminTimeout(payload: any) {
  // jsonwebtoken sets iat (seconds) by default
  const iatMs = typeof payload?.iat === "number" ? payload.iat * 1000 : null;
  if (!iatMs) return;
  if (Date.now() - iatMs > adminSessionMaxMs()) {
    throw new ApiError("unauthorized", 401, "Admin session timed out");
  }
}

/**
 * Returns current user (authenticated) and checks isBlocked + session integrity.
 */
export async function requireUser() {
  const payload = getUserPayloadFromCookie();
  if (!payload?.userId) throw new ApiError("unauthorized", 401);

  const user = await prisma.user.findUnique({ where: { id: payload.userId } });
  if (!user) throw new ApiError("unauthorized", 401);
  if (user.isBlocked) throw new ApiError("forbidden", 403, "User is blocked");

  assertSession({ sessionToken: user.sessionToken ?? null, sessionVersion: user.sessionVersion }, payload);
  return user;
}

/**
 * Returns current admin user and checks role + isBlocked + session integrity.
 * Accepts ADMIN and SUPERADMIN.
 */
export async function requireAdmin() {
  const payload = getAdminPayloadFromCookie();
  if (!payload?.userId) throw new ApiError("unauthorized", 401);

  assertAdminTimeout(payload as any);

  const user = await prisma.user.findUnique({ where: { id: payload.userId } });
  if (!user) throw new ApiError("unauthorized", 401);
  if (user.isBlocked) throw new ApiError("forbidden", 403, "User is blocked");
  if (user.role !== "ADMIN" && user.role !== "SUPERADMIN") {
    throw new ApiError("forbidden", 403, "Not an admin");
  }

  assertSession({ sessionToken: user.sessionToken ?? null, sessionVersion: user.sessionVersion }, payload);
  return user;
}
