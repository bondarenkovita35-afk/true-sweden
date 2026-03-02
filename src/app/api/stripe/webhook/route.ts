import { headers } from "next/headers";
import { prisma } from "../../../../lib/prisma";
import { getStripe } from "../../../../lib/stripe";
import { fail, ok } from "../../../../lib/api/http";
import { enqueueEmail } from "../../../../lib/email/queue";
import { paymentSuccessTemplate } from "../../../../lib/email/templates";
import type { Prisma } from "@prisma/client";

/**
 * Stripe Webhook endpoint.
 * IMPORTANT: This route is exempted from CSRF same-origin checks in withErrorHandler.
 *
 * Configure in Stripe (test mode):
 * - Endpoint URL: {APP_URL}/api/stripe/webhook
 * - Events: checkout.session.completed, payment_intent.succeeded (optional)
 */
export async function POST(req: Request) {
  const stripe = getStripe();
  const whSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!whSecret) return fail("stripe_config_missing", 500, "STRIPE_WEBHOOK_SECRET is missing");

  const sig = headers().get("stripe-signature");
  if (!sig) return fail("stripe_signature_missing", 400);

  const rawBody = await req.text();

  let event: any;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, whSecret);
  } catch (e: any) {
    return fail("stripe_signature_invalid", 400, e?.message);
  }

  // Handle events
  try {
    // Idempotency: store Stripe event id first. If already processed -> ACK and stop.
    try {
      await prisma.stripeWebhookEvent.create({
        data: {
          eventId: event.id,
          type: event.type,
          orderId:
            (event?.data?.object as any)?.metadata?.orderId || (event?.data?.object as any)?.metadata?.order_id || null,
          stripeSessionId: (event?.data?.object as any)?.id || null,
          stripePaymentIntentId:
            (event?.data?.object as any)?.payment_intent || (event?.data?.object as any)?.id || null,
        },
      });
    } catch (e: any) {
      // P2002 = unique constraint (event already stored)
      if (e?.code === "P2002") {
        // Already processed this Stripe event.
        return ok({ received: true, duplicate: true });
      }
      throw e;
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as any;
      const orderId = session?.metadata?.orderId as string | undefined;
      const paymentIntent = session?.payment_intent as string | null;

      // AI credits pack purchase
      const aiCredits = session?.metadata?.aiCredits as string | undefined;
      const aiUserId = session?.metadata?.userId as string | undefined;
      const kind = session?.metadata?.kind as string | undefined;

      if (kind === "AI_PACK" && aiCredits && aiUserId) {
        const creditsToAdd = Math.max(0, Number(aiCredits) || 0);
        if (creditsToAdd > 0) {
          await prisma.userAiCredits.upsert({
            where: { userId: aiUserId },
            create: { userId: aiUserId, credits: creditsToAdd },
            update: { credits: { increment: creditsToAdd } },
          });
        }
      }

      if (orderId) {
        // Update order as paid (idempotent): if already PAID, do nothing.
        const amountTotal = typeof session?.amount_total === "number" ? session.amount_total : null; // in öre
        const amountPaidSek = amountTotal != null ? amountTotal / 100 : undefined;

        const updatedInfo = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
          const order = await tx.order.findUnique({ where: { id: orderId } });
          if (!order) return null;
          if (order.paymentStatus === "PAID") return null;

          await tx.order.update({
            where: { id: orderId },
            data: {
              paymentStatus: "PAID",
              status: "PAID",
              stripeSessionId: session.id,
              stripePaymentIntentId: paymentIntent || undefined,
              currency: (session?.currency || "sek").toUpperCase(),
              amountPaidSek: amountPaidSek ?? undefined,
              paidAt: new Date(),
            },
          });

          await tx.orderEvent.create({
            data: {
              orderId,
              type: "PAYMENT",
              message: `Stripe webhook: checkout.session.completed (session ${session.id})`,
            },
          });

          return {
            email: order.email,
            firstName: order.firstName,
            orderNo: order.orderNo,
            amountPaidSek: amountPaidSek ?? order.totalSek,
          };
        });

        if (updatedInfo?.email) {
          const subject = `True Sweden — Оплату отримано за замовлення #${updatedInfo.orderNo}`;
          const html = paymentSuccessTemplate({
            name: updatedInfo.firstName || "Customer",
            orderNo: updatedInfo.orderNo,
            amountSek: Number(updatedInfo.amountPaidSek || 0),
          });
          await enqueueEmail({ to: updatedInfo.email, subject, html });
        }
      }
    }

    // Optional: keep for robustness
    if (event.type === "payment_intent.succeeded") {
      const pi = event.data.object as any;
      // If you want, you can map payment_intent -> order via metadata
      const orderId = pi?.metadata?.orderId as string | undefined;
      if (orderId) {
        const updatedInfo2 = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
          const order = await tx.order.findUnique({ where: { id: orderId } });
          if (!order) return null;
          if (order.paymentStatus === "PAID") return null;

          await tx.order.update({
            where: { id: orderId },
            data: {
              paymentStatus: "PAID",
              status: "PAID",
              stripePaymentIntentId: pi.id,
              currency: (pi?.currency || "sek").toUpperCase(),
              amountPaidSek: typeof pi?.amount_received === "number" ? pi.amount_received / 100 : undefined,
              paidAt: new Date(),
            },
          });

          await tx.orderEvent.create({
            data: {
              orderId,
              type: "PAYMENT",
              message: `Stripe webhook: payment_intent.succeeded (${pi.id})`,
            },
          });

          return {
            email: order.email,
            firstName: order.firstName,
            orderNo: order.orderNo,
            amountPaidSek: typeof pi?.amount_received === "number" ? pi.amount_received / 100 : order.totalSek,
          };
        });

        if (updatedInfo2?.email) {
          const subject = `True Sweden — Оплату отримано за замовлення #${updatedInfo2.orderNo}`;
          const html = paymentSuccessTemplate({
            name: updatedInfo2.firstName || "Customer",
            orderNo: updatedInfo2.orderNo,
            amountSek: Number(updatedInfo2.amountPaidSek || 0),
          });
          await enqueueEmail({ to: updatedInfo2.email, subject, html });
        }
      }
    }
  } catch (e: any) {
    // Stripe expects 2xx for successful receipt. If DB update fails, return 500.
    return fail("webhook_processing_failed", 500, e?.message);
  }

  // Acknowledge receipt
  return ok({ received: true });
}
