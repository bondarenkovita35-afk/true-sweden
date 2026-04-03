# True Sweden — Market-ready checklist (MVP)

## 0) Security baseline (must)
- Update Next.js to a patched version in the 14.2.x line (**14.2.35+**) and reinstall deps.
- Run `npm audit` and fix what you can without breaking the app (`npm audit fix`).

## 1) Local run (dev)
```bash
npm install
npx prisma generate
npm run dev
```

## 2) Functional smoke tests (must pass)
- User:
  - Register / Login
  - Open `/account`
  - Create order on `/order` (must return 200, order number shown)
  - Open `/account` → “My orders” shows new order
- Admin:
  - Open `/admin-login` and login
  - `/admin/orders` list loads
  - Open an order → change `status` (PATCH) → customer email sent (if SMTP configured)

## 3) Email (recommended)
Set SMTP in `.env` (see `.env.example`).
If SMTP is not configured — the system will still queue emails, but they won’t be delivered.

## 4) Production deploy (simple)
- Use a real PostgreSQL database (managed) and set `DATABASE_URL`.
- Set `JWT_SECRET` (strong random) and `NEXT_PUBLIC_SITE_URL`.
- Build and run:
```bash
npm run build
npm start
```

## 5) “First paid clients” minimum
- Add Terms/Privacy pages (can be simple).
- Add basic support email + contact form.
- Add clear delivery & payment instructions in UI.
