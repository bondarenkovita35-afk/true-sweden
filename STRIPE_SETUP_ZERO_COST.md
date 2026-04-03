# Stripe (Test Mode) — Zero Cost setup

This project includes Stripe Checkout + Webhook support.

## 1) Create Stripe test keys

In Stripe dashboard (Test mode):

- Copy **Secret key** → put into `.env` as `STRIPE_SECRET_KEY`
- Create a **Webhook endpoint** → you will get **Signing secret** → put into `.env` as `STRIPE_WEBHOOK_SECRET`

## 2) Local webhook testing (recommended)

Use Stripe CLI (free) to forward webhooks to your local app.

Example:

```bash
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Stripe CLI will output a webhook secret like `whsec_...` — use it as `STRIPE_WEBHOOK_SECRET`.

## 3) App URLs

Set `APP_URL` in `.env`:

```ini
APP_URL=http://localhost:3000
```

## 4) How it works

- User opens order details and clicks **"Оплатити карткою"**.
- `/api/stripe/checkout` creates a Checkout Session for `order.totalSek`.
- Stripe redirects back to `/user/orders/:id?paid=1`.
- Webhook `/api/stripe/webhook` marks order as **PAID** automatically.

## 5) Webhook events to enable

- `checkout.session.completed` (required)
- `payment_intent.succeeded` (optional)
