import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as { path?: string } | null;
    const path = String(body?.path || "/").slice(0, 300);

    const d = new Date();
    d.setHours(0, 0, 0, 0);

    await prisma.visitDay.upsert({
      where: { date: d },
      create: { date: d, count: 1 },
      update: { count: { increment: 1 } },
    });

    // We don't store path to keep it privacy-friendly and lightweight.
    return NextResponse.json({ ok: true, path });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
