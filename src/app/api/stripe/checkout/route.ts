import { z } from "zod";
import { prisma } from "../../../../lib/prisma";
import { requireUser } from "../../../../lib/guards";
import { withErrorHandler } from "../../../../lib/api/withErrorHandler";
import { ok, ApiError, fail } from "../../../../lib/api/http";
import { getStripe, getAppUrl } from "../../../../lib/stripe";

const CheckoutSchema = z
  .object({
    orderId: z.string().uuid(),
  })
  .strict();

/**
 * Creates a Stripe Checkout Session (TEST mode in Zero Cost phase).
 * User must be authenticated and own the order.
 */
export const POST = withErrorHandler(async (req: Request) => {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_PUBLISHABLE_KEY) {
    return fail("stripe_not_configured", 501, "Stripe is not configured");
  }

  const user = await requireUser();
  const bodyRaw = await req.json().catch(() => ({}));
  const { orderId } = CheckoutSchema.parse(bodyRaw);

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.userId !== user.id) throw new ApiError("not_found", 404, "Order not found");

  if (order.paymentStatus === "PAID") {
    return fail("already_paid", 409, "Order is already paid");
  }

  // Stripe uses smallest currency unit (öre for SEK)
  const amountOre = Math.max(0, Math.round((order.totalSek || 0) * 100));
  if (!amountOre) throw new ApiError("invalid_amount", 400, "Order total is 0");

  const stripe = getStripe();
  const idempotencyKey = req.headers.get("x-idempotency-key") || `checkout:${user.id}:${order.id}`;
  const appUrl = getAppUrl(req);

  // Idempotency: avoid duplicate Stripe sessions on double click.
  const existingReq = await prisma.stripeCheckoutRequest.findUnique({ where: { key: idempotencyKey } }).catch(() => null);
  if (existingReq?.sessionId) {
    const existingSession = await stripe.checkout.sessions.retrieve(existingReq.sessionId).catch(() => null as any);
    return ok({ sessionId: existingReq.sessionId, url: (existingSession as any)?.url || null, reused: true });
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: order.email || user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "sek",
          unit_amount: amountOre,
          product_data: {
            name: `True Sweden — Order #${order.orderNo}`,
            description: "Intermediary purchase + delivery service",
          },
        },
      },
    ],
    success_url: `${appUrl}/account/orders/${order.id}?paid=1`,
    cancel_url: `${appUrl}/account/orders/${order.id}?cancelled=1`,
    metadata: {
      orderId: order.id,
      orderNo: String(order.orderNo),
      userId: user.id,
    },
  });

  // Store idempotency record (if duplicate key slipped through, return existing).
  try {
    await prisma.stripeCheckoutRequest.create({
      data: { key: idempotencyKey, orderId: order.id, userId: user.id, sessionId: session.id },
    });
  } catch (e: any) {
    // P2002 = unique constraint (duplicate idempotency key)
    if (e?.code === "P2002") {
      const dup = await prisma.stripeCheckoutRequest.findUnique({ where: { key: idempotencyKey } });
      if (dup?.sessionId) {
        const existingSession = await stripe.checkout.sessions.retrieve(dup.sessionId).catch(() => null as any);
        return ok({ sessionId: dup.sessionId, url: (existingSession as any)?.url || null, reused: true });
      }
    }
    throw e;
  }

  await prisma.order.update({
    where: { id: order.id },
    data: {
      stripeSessionId: session.id,
      currency: "SEK",
    },
  });

  // Mark as awaiting payment (best-effort)
  if (order.status === "PROCESSING") {
    await prisma.order.update({ where: { id: order.id }, data: { status: "AWAITING_PAYMENT" } });
  }

  await prisma.orderEvent.create({
    data: {
      orderId: order.id,
      actorId: user.id,
      actorEmail: user.email,
      type: "PAYMENT",
      message: `Stripe checkout created: ${session.id}`,
    },
  });

  return ok({
    sessionId: session.id,
    url: session.url,
  });
});
