import { z } from "zod";
import { prisma } from "../../../../../lib/prisma";
import { requireUser } from "../../../../../lib/guards";
import { withErrorHandler } from "../../../../../lib/api/withErrorHandler";
import { ok, ApiError, fail } from "../../../../../lib/api/http";
import { getStripe, getAppUrl } from "../../../../../lib/stripe";

const PackSchema = z
  .object({
    pack: z.enum(["S10", "S30"]),
  })
  .strict();

const PACKS: Record<string, { credits: number; priceUsdCents: number; title: string }> = {
  "S10": { credits: 10, priceUsdCents: 500, title: "AI‑примірки — 10" },
  "S30": { credits: 30, priceUsdCents: 1000, title: "AI‑примірки — 30" },};

/**
 * Creates a Stripe Checkout Session for AI credit packs.
 * Requires STRIPE_SECRET_KEY.
 */
export const POST = withErrorHandler(async (req: Request) => {
  // Test/MVP mode: billing can be disabled even if Stripe keys are missing.
  if (String(process.env.BILLING_ENABLED || "1") === "0") {
    return ok({ disabled: true, message: "Billing disabled (test mode)" });
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    return fail("stripe_disabled", 503, "Payments are temporarily disabled");
  }

  const user = await requireUser();
  const bodyRaw = await req.json().catch(() => ({}));
  const { pack } = PackSchema.parse(bodyRaw);
  const p = PACKS[pack];
  if (!p) throw new ApiError("bad_request", 400, "Unknown pack");

  const stripe = getStripe();
  const appUrl = getAppUrl(req);

  const idempotencyKey = req.headers.get("x-idempotency-key") || `ai-pack:${user.id}:${pack}`;
  const existing = await prisma.stripeCheckoutRequest.findUnique({ where: { key: idempotencyKey } }).catch(() => null);
  if (existing?.sessionId) {
    const s = await stripe.checkout.sessions.retrieve(existing.sessionId).catch(() => null as any);
    return ok({ sessionId: existing.sessionId, url: (s as any)?.url || null, reused: true });
  }

  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: p.priceUsdCents,
            product_data: {
              name: p.title,
              description: "Credits for AI virtual try-on",
            },
          },
        },
      ],
      success_url: `${appUrl}/ai-fitting?paid=1&pack=${pack}`,
      cancel_url: `${appUrl}/ai-fitting?cancelled=1`,
      metadata: {
        aiPack: pack,
        aiCredits: String(p.credits),
        userId: user.id,
        userEmail: user.email,
        kind: "AI_PACK",
      },
    },
    {
      idempotencyKey,
    }
  );

  // Store idempotency record
  try {
    await prisma.stripeCheckoutRequest.create({
      data: {
        key: idempotencyKey,
        // Reuse existing table: orderId is required in schema, but we don't have an order.
        // Use a synthetic value.
        orderId: `AI_PACK_${pack}`,
        userId: user.id,
        sessionId: session.id,
      },
    });
  } catch {
    // ignore if duplicate
  }

  return ok({ sessionId: session.id, url: session.url });
});
