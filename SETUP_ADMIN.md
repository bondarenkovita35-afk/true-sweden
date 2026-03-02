# True Sweden — Полная админ-панель (инструкция)

Эта версия включает:
- отдельный вход в админку: `/admin-login` (отдельная cookie-сессия `admin_token`)
- админ-панель: `/admin` (Dashboard, Заказы, Пользователи, Магазины, Аналитика, Настройки)
- управление заказами: статусы, оплата, трек, даты, заметки, фактические расходы и расчёт прибыли
- управление пользователями: роли + блокировка
- настройки сайта (SiteSettings) и список магазинов (Shop)

---

## 0) Требования
- Node.js 18+ (лучше 20 LTS)
- Docker Desktop
- npm

Проверить:
```bash
node -v
docker -v
```

---

## 1) Установка проекта
1) Распакуй ZIP в новую папку (не поверх старого проекта).
2) Открой папку в VS Code.

---

## 2) Настройка `.env`
1) Скопируй `.env.example` → создай файл `.env`
2) Заполни минимум:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/true_sweden?schema=public"
JWT_SECRET="change_me_very_long_random_secret"
APP_URL="http://localhost:3000"
```

⚠️ `JWT_SECRET` обязательно замени на длинную строку.

---

## 3) Запуск PostgreSQL в Docker
```bash
docker compose up -d
docker ps
```

---

## 4) Установка зависимостей
```bash
npm install
```

---

## 5) Prisma: миграции + генерация клиента
Эта версия обновляет схему БД (Role SUPERADMIN, User.isBlocked, новые поля в Order, модели SiteSettings/Shop).

Запусти миграцию:
```bash
npx prisma migrate dev --name admin_panel_v1
```

Если у тебя БД уже “боевая” и ты не хочешь dev-миграции — используй:
```bash
npx prisma migrate deploy
```

---

## 6) Создать администратора
```bash
node scripts/create-admin.cjs
```

По умолчанию:
- email: `admin@truesweden.com`
- password: `Admin12345!`

---

## 7) Запуск проекта
```bash
npm run dev
```

Открыть:
- Сайт: http://localhost:3000
- Админ-логин: http://localhost:3000/admin-login
- Админ-панель: http://localhost:3000/admin

---

## 8) Тест полного цикла (как в реальной работе)
### A) Клиент создаёт заказ
1) Выйди из админки (или открой Incognito).
2) Зарегистрируй обычного пользователя и создай заказ (страница заказа на сайте).
3) Заказ появится в БД.

### B) Админ обрабатывает заказ
1) Зайди в `/admin-login`
2) Открой `/admin/orders`
3) Нажми на заказ → заполни:
   - оплату (PAID/UNPAID)
   - трек-номер
   - даты (purchased/shipped/delivered)
   - заметки
   - фактические расходы → увидишь прибыль

---

## 9) Если “не пускает” в админку
Очисть cookies:
- DevTools → Application → Cookies → удалить `token` и `admin_token`

---

## 10) Что хранится в базе
- **Order** хранит “снимок” суммы/курса/мита на момент заказа (чтобы у клиента не менялись цифры).
- Админ добавляет фактические расходы и получает прибыль.

