import { prisma } from "../../../lib/prisma";
import { requireUser } from "../../../lib/guards";
import { ok } from "../../../lib/api/http";
import { withErrorHandler } from "../../../lib/api/withErrorHandler";
import { getPublicNumber } from "@/lib/dto/orderDto";
import { z } from "zod";

const CartItemSchema = z.object({
  url: z.string().min(1),
  qty: z.number().int().positive(),
  unitPriceSek: z.number().nonnegative(),
  unitWeightKg: z.number().nonnegative(),
  size: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
}).strict();

const TotalsSchema = z.object({
  goodsSek: z.number().nonnegative(),
  weightKg: z.number().nonnegative(),
  serviceFeeSek: z.number().nonnegative(),
  shippingSek: z.number().nonnegative(),
  dutySek: z.number().nonnegative(),
  dutyRate: z.number().nonnegative(),
  sekToUsd: z.number().nonnegative(),
  totalSek: z.number().nonnegative(),
  totalUsd: z.number().nonnegative(),
  // optional snapshots
  sekToUah: z.number().nonnegative().optional(),
  totalUah: z.number().nonnegative().optional(),
}).strict();

const CreateOrderSchema = z.object({
  firstName: z.string().min(1).transform((v)=>v.trim()),
  lastName: z.string().min(1).transform((v)=>v.trim()),
  email: z.string().email().transform((v)=>v.trim().toLowerCase()),
  phone: z.string().min(1).transform((v)=>v.trim()),
  npCity: z.string().min(1).transform((v)=>v.trim()),
  npBranch: z.string().min(1).transform((v)=>v.trim()),
  comment: z.string().optional().default("").transform((v)=>String(v||"").trim()),
  links: z.string().optional().default("").transform((v)=>String(v||"").trim()),
  cart: z.array(CartItemSchema).min(1),
  totals: TotalsSchema,
}).strict();

/**
 * Create order (authenticated).
 */
export const POST = withErrorHandler(async (req: Request) => {
  const user = await requireUser();
  const bodyRaw = await req.json().catch(() => ({}));
  const body = CreateOrderSchema.parse(bodyRaw);

  const created = await prisma.order.create({
    data: {
      userId: user.id,

      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      phone: body.phone,
      npCity: body.npCity,
      npBranch: body.npBranch,
      comment: body.comment || null,
      links: body.links || null,

      sekToUah: body.totals.sekToUah ?? 0,
      totalUah: body.totals.totalUah ?? 0,

      goodsSek: body.totals.goodsSek,
      weightKg: body.totals.weightKg,
      serviceFeeSek: body.totals.serviceFeeSek,
      shippingSek: body.totals.shippingSek,
      dutySek: body.totals.dutySek,
      dutyRate: body.totals.dutyRate,
      sekToUsd: body.totals.sekToUsd,
      totalSek: body.totals.totalSek,
      totalUsd: body.totals.totalUsd,
      totalAmount: body.totals.totalSek,

      items: {
        create: body.cart.map((it) => ({
          url: it.url,
          qty: it.qty,
          unitPriceSek: it.unitPriceSek,
          unitWeightKg: it.unitWeightKg,
          size: it.size ?? null,
          color: it.color ?? null,
          note: it.note ?? null,
        })),
      },
      events: {
        create: {
          type: "SYSTEM",
          message: "Order created",
          actorId: user.id,
          actorEmail: user.email,
        },
      },
    },
    include: { items: true },
  });

  // DTO: keep DB model internal; expose publicNumber for frontend.
  return ok({
    order: {
      id: created.id,
      publicNumber: getPublicNumber(created as any),
      status: created.status,
      paymentStatus: created.paymentStatus,
      totalSek: created.totalSek,
      totalUsd: created.totalUsd,
      createdAt: created.createdAt.toISOString(),
      items: created.items,
    },
  });
});
