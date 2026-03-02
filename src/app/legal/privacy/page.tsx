export const metadata = {
  title: "Політика конфіденційності — True Sweden",
  description:
    "Політика конфіденційності сервісу True Sweden. Як ми збираємо, зберігаємо та використовуємо персональні дані.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="ts-page ts-legal">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h1">Політика конфіденційності</h1>
          <p className="ts-lead">
            Ця Політика конфіденційності пояснює, як сервіс True Sweden
            збирає, використовує та захищає персональні дані користувачів.
          </p>
        </div>

        <div className="ts-divider" />

        <div className="ts-card ts-section">
          <h2 className="ts-h2">1. Загальні положення</h2>
          <p className="ts-text">
            True Sweden поважає ваше право на приватність і зобов’язується
            захищати персональні дані відповідно до чинного законодавства,
            включно з Загальним регламентом захисту даних (GDPR).
          </p>
          <p className="ts-text">
            Використовуючи наш сайт та сервіси, ви погоджуєтеся з умовами
            цієї Політики конфіденційності.
          </p>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">2. Які дані ми збираємо</h2>
          <ul className="ts-list">
            <li>Ім’я та прізвище</li>
            <li>Контактні дані (email, телефон)</li>
            <li>Адресу доставки</li>
            <li>Інформацію про замовлення та обрані товари</li>
            <li>Технічні дані (IP-адреса, тип пристрою, браузер)</li>
          </ul>
          <p className="ts-text">
            Ми збираємо лише ті дані, які необхідні для надання наших послуг.
          </p>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">3. Як ми використовуємо ваші дані</h2>
          <ul className="ts-list">
            <li>Для обробки та виконання замовлень</li>
            <li>Для зв’язку з вами щодо статусу замовлення</li>
            <li>Для організації доставки</li>
            <li>Для покращення якості сервісу та сайту</li>
            <li>Для виконання юридичних зобов’язань</li>
          </ul>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">4. Передача даних третім сторонам</h2>
          <p className="ts-text">
            Ми можемо передавати ваші дані третім сторонам лише у межах,
            необхідних для виконання замовлення, зокрема:
          </p>
          <ul className="ts-list">
            <li>Логістичним компаніям</li>
            <li>Платіжним провайдерам</li>
            <li>Партнерам, залученим до обробки замовлення</li>
          </ul>
          <p className="ts-text">
            Ми ніколи не продаємо та не передаємо персональні дані з
            маркетинговою метою без вашої згоди.
          </p>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">5. Зберігання та захист даних</h2>
          <p className="ts-text">
            Ми застосовуємо технічні та організаційні заходи безпеки для
            захисту персональних даних від втрати, несанкціонованого доступу
            або розголошення.
          </p>
          <p className="ts-text">
            Дані зберігаються лише протягом часу, необхідного для цілей,
            зазначених у цій Політиці.
          </p>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">6. Права користувача</h2>
          <ul className="ts-list">
            <li>Отримувати інформацію про свої персональні дані</li>
            <li>Вимагати виправлення або оновлення даних</li>
            <li>Вимагати видалення даних (у межах закону)</li>
            <li>Відкликати згоду на обробку даних</li>
          </ul>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">7. Cookies та аналітика</h2>
          <p className="ts-text">
            Наш сайт може використовувати cookies та аналітичні інструменти
            для коректної роботи та покращення користувацького досвіду.
            Детальніше — у Політиці cookies.
          </p>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">8. Зміни до Політики</h2>
          <p className="ts-text">
            Ми можемо оновлювати цю Політику конфіденційності. Актуальна
            версія завжди доступна на цій сторінці.
          </p>
        </div>

        <div className="ts-card ts-section">
          <h2 className="ts-h2">9. Контакти</h2>
          <p className="ts-text">
            Якщо у вас виникли питання щодо обробки персональних даних,
            зв’яжіться з нами через сторінку Contact.
          </p>
        </div>

        <p className="ts-muted" style={{ marginTop: 16 }}>
          Останнє оновлення: 2026
        </p>
      </div>
    </div>
  );
}
