# True Sweden — V4 (Investor-ready, Free-tier)

Цель: запустить проект как стартап **без вложений (0 SEK)** до масштаба.

## 0) Что изменилось в V4
- ✅ Добавлен `zod` (валидация payload) для login/register/admin-login.
- ✅ Добавлен best-effort `rate limiting` (защита от брутфорса) для login/register.
- ✅ Добавлены базовые security headers в `middleware.ts`.
- ✅ Добавлена команда `npm run setup` (one-command local setup).

> Важно: rate limiting на free/serverless — best-effort (память может очищаться). Для раннего этапа достаточно.

---

## 1) Локальный запуск (Windows)

### 1. Установить
- Node.js 18 или 20
- Docker Desktop

Проверка:
```bash
node -v
npm -v
docker --version
```

### 2. Создать `.env`
Скопируй `.env.example` → `.env` и проверь переменные:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/true_sweden?schema=public"
JWT_SECRET="change_me_in_prod"
APP_URL=http://localhost:3000
```

### 3. Запуск одной командой
```bash
npm run setup
npm run dev
```

Открыть:
- Site: http://localhost:3000
- Admin login: http://localhost:3000/admin-login

---

## 2) Бесплатный деплой (когда проект готов)

### A) Бесплатная база Postgres (Supabase Free)
1) Создай проект в Supabase
2) Скопируй Connection string (DATABASE_URL)
3) На стороне Supabase включи/проверь:
- Region: EU (если доступно)
- SSL: по умолчанию

### B) Бесплатный хостинг (Vercel Free)
1) Залей проект в GitHub
2) Импортируй репозиторий в Vercel
3) В Vercel → Project Settings → Environment Variables:
- `DATABASE_URL` = строка из Supabase
- `JWT_SECRET` = длинный секрет
- `APP_URL` = URL проекта на Vercel

4) Deploy

### C) Prisma migrations на проде
Vercel сам выполнит `next build`, но миграции нужно запускать:
- либо через отдельный deploy-hook/скрипт
- либо вручную из локального:
```bash
npx prisma migrate deploy
```

---

## 3) Когда начнём платить
Обычно платежи появляются при росте:
- много трафика/билда на Vercel
- большая база и бэкапы
- много email

До 1000 заказов/месяц — чаще всего хватает Free.


## Troubleshooting
- If you see `table public.User does not exist`, run:
  - `npx prisma generate`
  - `npx prisma db push`
  - `node scripts/create-admin.cjs`

- If Docker says container name is already in use, run:
  - `docker rm -f true-sweden-db`

