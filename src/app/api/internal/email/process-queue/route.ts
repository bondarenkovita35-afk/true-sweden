import { z } from "zod";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { ok, fail } from "@/lib/api/http";
import { processEmailQueue } from "@/lib/email/queue";

function checkSecret(req: Request) {
  const secret = process.env.EMAIL_QUEUE_SECRET;
  if (!secret) return true; // local dev convenience

  const header = req.headers.get("x-email-queue-secret");
  const url = new URL(req.url);
  const q = url.searchParams.get("secret");
  return header === secret || q === secret;
}

const BodySchema = z
  .object({
    limit: z.number().int().min(1).max(100).optional(),
  })
  .partial();

export const POST = withErrorHandler(async (req: Request) => {
  if (!checkSecret(req)) return fail("unauthorized", 401);

  const body = await req.json().catch(() => ({}));
  const parsed = BodySchema.safeParse(body);
  const limit = parsed.success ? parsed.data.limit : undefined;

  const result = await processEmailQueue({ limit });
  return ok(result);
});

export const GET = withErrorHandler(async (req: Request) => {
  if (!checkSecret(req)) return fail("unauthorized", 401);
  const url = new URL(req.url);
  const limit = Number(url.searchParams.get("limit") || "25") || 25;
  const result = await processEmailQueue({ limit });
  return ok(result);
});
