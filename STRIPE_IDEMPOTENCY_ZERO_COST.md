# Stripe webhook idempotency (Zero Cost)

This project processes **each Stripe webhook event only once**.

## How it works
- A new table `StripeWebhookEvent` stores Stripe `event.id` with a unique constraint.
- The webhook endpoint (`/api/stripe/webhook`) **creates** a row first.
- If the same event is delivered again (Stripe retries), Prisma throws `P2002` (unique violation).
- In that case the webhook returns `200 OK` with `{ duplicate: true }` and **does not** update the order again.

## Why it matters
- Prevents double-processing (duplicate status changes, duplicate order events, double emails, etc.)
- Makes the system stable under retries and network glitches

## What you need to do
After updating to this version, run Prisma migrations:

```bash
npx prisma generate
npx prisma migrate dev
```
