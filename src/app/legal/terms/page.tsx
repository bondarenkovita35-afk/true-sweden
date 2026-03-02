export const metadata = {
  title: "Умови користування — True Sweden",
  description: "Умови користування сервісом True Sweden (чернетка).",
};

export default function TermsPage() {
  return (
    <div className="ts-page ts-legal">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h1">Умови користування</h1>
          <p className="ts-lead">
            Умови користування. Нижче — базові правила використання
            сервісу True Sweden.
          </p>
        </div>

        <div className="ts-divider" />

        <div className="ts-card ts-section">
          <h2 className="ts-h2">1. Загальна інформація</h2>
          <p className="ts-text">
            True Sweden — сервіс допомоги з покупками у Швеції та організацією
            доставки до України. Ми купуємо товар за вашим запитом, перевіряємо,
            пакуємо та передаємо в логістику.
          </p>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">2. Як оформлюється замовлення</h2>
          <ul className="ts-list">
            <li>Ви надаєте посилання/опис товару та потрібні параметри (розмір, колір тощо).</li>
            <li>Ми підтверджуємо доступність, розрахунок та терміни.</li>
            <li>Після оплати ми купуємо товар і формуємо відправлення.</li>
          </ul>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">3. Оплата</h2>
          <p className="ts-text">
            Оплата здійснюється у гривні. Підсумкова сума включає: вартість товару,
            сервісний збір та доставку. Деталі розрахунку узгоджуються перед оплатою.
          </p>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">4. Доставка</h2>
          <p className="ts-text">
            Орієнтовні терміни доставки залежать від наявності товару, обробки в
            магазинах та роботи логістичних партнерів. Ми надаємо трекінг або
            статус-оновлення, якщо це доступно.
          </p>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">5. Повернення</h2>
          <p className="ts-text">
            Можливість повернення залежить від правил конкретного магазину та стану
            товару. Якщо потрібне повернення — ми підкажемо процес і умови.
            Витрати на повернення, як правило, оплачує клієнт.
          </p>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">6. Відповідальність</h2>
          <p className="ts-text">
            Ми відповідаємо за сервісну частину: купівлю, перевірку та передачу
            посилки в логістику. Ми не є виробником товарів і не можемо
            гарантувати індивідуальні особливості виробництва.
          </p>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">7. Контакти</h2>
          <p className="ts-text">
            Якщо у вас є питання щодо умов — напишіть нам через сторінку Contact
            або у ваш месенджер-канал.
          </p>
        </div>

        <p className="ts-muted" style={{ marginTop: 14 }}>
          Останнє оновлення: (вкажемо дату перед релізом)
        </p>
      </div>
    </div>
  );
}
