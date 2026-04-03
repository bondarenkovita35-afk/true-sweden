import Container from "../../components/site/Container";
import Card from "../../components/ui/Card";

export default function AboutPage() {
  return (
    <div className="ts-page ts-home">
      <Container>
        <div className="ts-shell">
          <Card title="Про сервіс">
            <h1 className="ts-h1" style={{ fontSize: 40 }}>Преміальний сервіс покупок у Швеції — не виходячи з дому</h1>
            <p className="ts-lead">
              Ми купуємо для вас у шведських магазинах та доставляємо в Україну. Без поїздок, без ризиків,
              з персональним супроводом і онлайн-приміркою.
            </p>
            <div className="ts-divider" />
            <div style={{ lineHeight: 1.75 }}>
              <strong>True Sweden — це не інтернет-магазин.</strong> Це сервіс особистих покупок у Швеції для клієнтів, які цінують комфорт, час і якість.
              <br /><br />
              Ми працюємо напряму зі шведськими магазинами та брендами. Ви отримуєте оригінальні товари за ціною магазину,
              сплачуючи лише сервіс та доставку.
            </div>
          </Card>

          <div className="ts-divider" />

          <Card title="Чому нам довіряють">
            <div style={{ display: "grid", gap: 10 }}>
              <div>✓ Купівля напряму в магазинах Швеції</div>
              <div>✓ Без націнок на товар і прихованих комісій</div>
              <div>✓ Персональний супровід кожного замовлення</div>
              <div>✓ Контроль, перевірка та упаковка перед відправкою</div>
              <div>✓ Прозора калькуляція вартості</div>
            </div>
          </Card>

          <div className="ts-divider" />

          <Card title="AI-примірочна — перша в Україні">
            <div style={{ lineHeight: 1.75 }}>
              True Sweden — перший сервіс в Україні, де ви можете приміряти одяг та взуття онлайн, не виходячи з дому.
            </div>
            <div className="ts-divider" />
            <div style={{ display: "grid", gap: 8, lineHeight: 1.7 }}>
              <div>1) Ви завантажуєте своє фото</div>
              <div>2) Додаєте посилання на товар</div>
              <div>3) Штучний інтелект створює візуалізацію, як цей товар виглядатиме саме на вас</div>
              <div style={{ color: "rgba(47,42,38,.62)" }}>Без магазинів. Без черг. Без помилкових покупок.</div>
            </div>
          </Card>

          <div className="ts-divider" />

          <Card title="Наш підхід">
            <div style={{ lineHeight: 1.75 }}>
              Ми не працюємо масово. Кожне замовлення — це окремий процес, контроль і відповідальність.
              <br />
              <strong>Менше клієнтів — вищий рівень сервісу.</strong>
              <br /><br />
              Покупка — Швеція. Доставка — Україна.
            </div>
          </Card>
        </div>
      </Container>
    </div>
  );
}
