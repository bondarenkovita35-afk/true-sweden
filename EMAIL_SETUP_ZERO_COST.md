# True Sweden — Email (Zero Cost)

This project supports **email verification** + **password reset** using **free SMTP** (e.g. Gmail App Password) and a **durable outbox queue** with retries.

## 1) Configure SMTP (free)

Add to `.env`:

```bash
APP_URL=http://localhost:3000

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=YOUR_GMAIL@gmail.com
SMTP_PASS=YOUR_APP_PASSWORD
SMTP_FROM="True Sweden <YOUR_GMAIL@gmail.com>"
```

> For Gmail you must create an **App Password** (Google Account → Security → App passwords). Do NOT use your normal password.

## 2) Email queue

Emails are stored in DB table `EmailOutbox` and sent:
- immediately on enqueue (best UX)
- if send fails → retried with backoff

Max attempts (optional):
```bash
EMAIL_MAX_ATTEMPTS=5
```

## 3) Manual queue processing (Zero Cost)

When you deploy later, you can call this endpoint via a cron job.

Set a secret (optional but recommended):
```bash
EMAIL_QUEUE_SECRET=some_long_random_secret
```

Then process queue:

```bash
curl -X POST "http://localhost:3000/api/internal/email/process-queue" \
  -H "x-email-queue-secret: some_long_random_secret" \
  -H "Content-Type: application/json" \
  -d '{"limit":25}'
```

Or GET:

```bash
curl "http://localhost:3000/api/internal/email/process-queue?limit=25&secret=some_long_random_secret"
```

## 4) Endpoints

- `POST /api/auth/register` → sends verification email (if SMTP configured)
- `POST /api/auth/resend-verification` → resends verification email
- `POST /api/auth/forgot-password` → sends reset email
- `POST /api/auth/reset-password` → resets password (+ optional notification)
- `POST /api/auth/verify-email` → verifies email

