import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withErrorHandler } from "@/lib/api/withErrorHandler";

export const GET = withErrorHandler(async () => {
  const startedAt = Date.now();
  await prisma.$queryRaw`SELECT 1`;
  const ms = Date.now() - startedAt;

  return NextResponse.json({
    ok: true,
    status: "healthy",
    db: "ok",
    latencyMs: ms,
    ts: new Date().toISOString(),
  });
});
