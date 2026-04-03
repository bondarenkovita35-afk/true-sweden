import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";

const BodySchema = z.object({
  orderId: z.string().min(1),
});

/**
 * Customer clicks "I paid" after making a manual transfer.
 * We store an order event; admin still verifies and marks PAID.
 */
export async function POST(req: Request) {
  const user = await requireUser();

  const json = await req.json().catch(() => null);
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { orderId } = parsed.data;
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, userId: true },
  });

  if (!order || order.userId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.orderEvent.create({
    data: {
      orderId: order.id,
      type: "PAYMENT",
      message:
        "Customer marked the order as paid via manual transfer. Please verify and mark as PAID.",
    },
  });

  return NextResponse.json({ ok: true });
}
