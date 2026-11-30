# True Sweden — запуск локально (Windows / macOS / Linux)
https://bondarenkovita35-afk.github.io/true-sweden/

## 1) Env файлы

Next.js автоматически читает **.env.local** и **.env**.

Рекомендация:
- **.env.local** — твои реальные секреты (НЕ коммитить)
- **.env.example** — пример (можно коммитить)

Скопируй пример:

```bash
copy .env.example .env.local
```

Заполни минимум:
- `DATABASE_URL` (Postgres)
- `JWT_SECRET` (любой длинный секрет)

Если хочешь реальные письма:
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`

### Что значит каждое поле (важное)

- `NEXT_PUBLIC_MANUAL_PAY_RECIPIENT_NAME` — имя получателя для «ручной оплаты» (в UI на странице оплаты), например `True Sweden`.
- `NEXT_PUBLIC_MANUAL_PAY_RECIPIENT_DETAILS` — реквизиты/текст: номер карты/IBAN/инструкции (показывается клиенту).
- `ADMIN_NOTIFY_EMAIL` — куда админ получает уведомления (можно твой Gmail).
- `ADMIN_INBOX_EMAIL` — адрес «публичной почты» проекта (например `info@truesweden.co`) — он будет указан как входящий ящик.
- `JWT_SECRET` — секрет для подписи токена. Должен быть **одинаковый** в одном окружении (локально / прод).

## 2) База + Prisma

```bash
npm i
npx prisma generate
npx prisma migrate dev
npm run seed
```

Если таблиц не хватает (например `AiCreditTopUpRequest`), значит миграции не применились — повтори `npx prisma migrate dev`.

## 3) Админ (логин/пароль)

Seed создаёт демо аккаунты, но если пароль «уехал» или ты меняла `.env.local`, используй:

```bash
npm run reset-admin
```

По умолчанию:
- `admin@truesweden.com`
- `Admin123456`

Можно переопределить в `.env.local`:
- `DEMO_ADMIN_EMAIL`
- `DEMO_ADMIN_PASSWORD`

## 4) Запуск

```bash
npm run dev
```

Сайт: http://localhost:3000

Админка: http://localhost:3000/admin

## 5) AI credits — действия админа

Когда клиент оплатил пакет примерок, он создаёт заявку на пополнение.

В админке открой:
`/admin/users`

Там есть блок **«Заявки на поповнення AI-кредитів»**:
- **Зарахувати** — добавит кредиты пользователю и пометит заявку как Approved
- **Відхилити** — пометит заявку как Declined
