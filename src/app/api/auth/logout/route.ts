import { ADMIN_COOKIE, USER_COOKIE, getUserPayloadFromCookie, getAdminPayloadFromCookie } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { ok } from "../../../../lib/api/http";
import { withErrorHandler } from "../../../../lib/api/withErrorHandler";

export const POST = withErrorHandler(async () => {
  const res = ok({ ok: true });
  res.cookies.set(USER_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  res.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  res.cookies.set("token", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
});
