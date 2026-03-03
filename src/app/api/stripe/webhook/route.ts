import { headers } from "next/headers";
import { prisma } from "../../../../lib/prisma";
import { getStripe } from "../../../../lib/stripe";
import { fail, ok } from "../../../../lib/api/http";
import { enqueueEmail } from "../../../../lib/email/queue";
import { paymentSuccessTemplate } from "../../../../lib/email/templates";

type UpdatedInfo = {
  email: string;
  firstName: string;
  orderNo: number;
  amountPaidSek: number;
};

// правильний тип транзакції без Prisma імпорту
type TxClient = Parameters<typeof prisma.$transaction>[0] extends (
  arg: infer T
) => any
  ? T
  : never;

/**
 * Stripe Webhook endpoint
 */
export async function POST(req: Request) {
  const stripe = getStripe();
  const whSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!whSecret)
    return fail("stripe_config_missing", 500, "STRIPE_WEBHOOK_SECRET is missing");

  const sig = headers().get("stripe-signature");
  if (!sig) return fail("stripe_signature_missing", 400);

  const rawBody = await req.text();

  let event: any;

  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, whSecret);
  } catch (e: any) {
    return fail("stripe_signature_invalid", 400, e?.message);
  }

  try {
    // ===== Idempotency =====
    try {
      await prisma.stripeWebhookEvent.create({
        data: {
          eventId: event.id,
          type: event.type,
          orderId:
            event?.data?.object?.metadata?.orderId ??
            event?.data?.object?.metadata?.order_id ??
            null,
          stripeSessionId: event?.data?.object?.id ?? null,
          stripePaymentIntentId:
            event?.data?.object?.payment_intent ??
            event?.data?.object?.id ??
            null,
        },
      });
    } catch (e: any) {
      if (e?.code === "P2002") {
        return ok({ received: true, duplicate: true });
      }
      throw e;
    }

    // =====================================================
    // checkout.session.completed
    // =====================================================
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as any;

      const orderId = session?.metadata?.orderId as string | undefined;
      const paymentIntent = session?.payment_intent ?? null;

      // ===== AI PACK =====
      const aiCredits = session?.metadata?.aiCredits;
      const aiUserId = session?.metadata?.userId;
      const kind = session?.metadata?.kind;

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

      // ===== ORDER PAYMENT =====
      if (orderId) {
        const amountTotal =
          typeof session?.amount_total === "number"
            ? session.amount_total
            : null;

        const amountPaidSek =
          amountTotal !== null ? amountTotal / 100 : undefined;

        const updatedInfo = await prisma.$transaction(
          async (tx: TxClient): Promise<UpdatedInfo | null> => {
            const order = await tx.order.findUnique({
              where: { id: orderId },
            });

            if (!order) return null;
            if (order.paymentStatus === "PAID") return null;

            await tx.order.update({
              where: { id: orderId },
              data: {
                paymentStatus: "PAID",
                status: "PAID",
                stripeSessionId: session.id,
                stripePaymentIntentId: paymentIntent ?? undefined,
                currency: (session?.currency || "sek").toUpperCase(),
                amountPaidSek: amountPaidSek ?? undefined,
                paidAt: new Date(),
              },
            });

            await tx.orderEvent.create({
              data: {
                orderId,
                type: "PAYMENT",
                message: `Stripe webhook: checkout.session.completed (${session.id})`,
              },
            });

            return {
              email: order.email,
              firstName: order.firstName,
              orderNo: order.orderNo,
              amountPaidSek:
                amountPaidSek ?? Number(order.totalSek ?? 0),
            };
          }
        );

        if (updatedInfo?.email) {
          const subject = `True Sweden — Оплату отримано за замовлення #${updatedInfo.orderNo}`;

          const html = paymentSuccessTemplate({
            name: updatedInfo.firstName || "Customer",
            orderNo: updatedInfo.orderNo,
            amountSek: Number(updatedInfo.amountPaidSek || 0),
          });

          await enqueueEmail({
            to: updatedInfo.email,
            subject,
            html,
          });
        }
      }
    }

    // =====================================================
    // payment_intent.succeeded
    // =====================================================
    if (event.type === "payment_intent.succeeded") {
      const pi = event.data.object as any;
      const orderId = pi?.metadata?.orderId as string | undefined;

      if (orderId) {
        const updatedInfo2 = await prisma.$transaction(
          async (tx: TxClient): Promise<UpdatedInfo | null> => {
            const order = await tx.order.findUnique({
              where: { id: orderId },
            });

            if (!order) return null;
            if (order.paymentStatus === "PAID") return null;

            await tx.order.update({
              where: { id: orderId },
              data: {
                paymentStatus: "PAID",
                status: "PAID",
                stripePaymentIntentId: pi.id,
                currency: (pi?.currency || "sek").toUpperCase(),
                amountPaidSek:
                  typeof pi?.amount_received === "number"
                    ? pi.amount_received / 100
                    : undefined,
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
              amountPaidSek:
                typeof pi?.amount_received === "number"
                  ? pi.amount_received / 100
                  : Number(order.totalSek ?? 0),
            };
          }
        );

        if (updatedInfo2?.email) {
          const subject = `True Sweden — Оплату отримано за замовлення #${updatedInfo2.orderNo}`;

          const html = paymentSuccessTemplate({
            name: updatedInfo2.firstName || "Customer",
            orderNo: updatedInfo2.orderNo,
            amountSek: Number(updatedInfo2.amountPaidSek || 0),
          });

          await enqueueEmail({
            to: updatedInfo2.email,
            subject,
            html,
          });
        }
      }
    }
  } catch (e: any) {
    return fail("webhook_processing_failed", 500, e?.message);
  }

  return ok({ received: true });
}