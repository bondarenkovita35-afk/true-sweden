import { NextResponse } from "next/server";
import { ADMIN_COOKIE, getAdminPayloadFromCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ok } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";

export const POST = withErrorHandler(async () => {
  const res = ok({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
});
