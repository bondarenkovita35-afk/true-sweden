import Button from "../components/ui/button";
import Container from "../components/site/Container";
import Card from "../components/ui/Card";

export default function HomePage() {
  return (
    <div className="ts-page ts-home">
      <Container>
        <div className="ts-shell">
          <div className="ts-card ts-section">
            <h1 className="ts-h1">Купуйте в Швеції — отримуйте вдома</h1>
            <p className="ts-lead">Сервіс покупок у шведських магазинах без поїздок, аеропортів і зайвих витрат.</p>
            <div className="ts-btnRow">
              <Button href="/order" variant="primary">Зробити замовлення</Button>
              <Button href="/stores" variant="ghost">Переглянути магазини</Button>
            </div>
          </div>

          <div className="ts-divider" />

          <Card title="Переваги сервісу">
            <div style={{ display: "grid", gap: 10 }}>
              <div>✓ Купівля напряму в магазинах Швеції</div>
              <div>✓ Без перельотів, готелів і зайвих клопотів</div>
              <div>✓ Підтримка на кожному етапі</div>
            </div>
          </Card>

          <div className="ts-divider" />

          {/* 3 photos block (no texts, user will replace images) */}
          <div className="ts-photoGrid ts-photoGridBig" aria-label="Брендові магазини">
            <div className="ts-photoCard ts-photoCardClean">
              <img src="/images/home/brand-1.jpg" alt="Brand photo 1" />
            </div>
            <div className="ts-photoCard ts-photoCardClean">
              <img src="/images/home/brand-2.jpg" alt="Brand photo 2" />
            </div>
            <div className="ts-photoCard ts-photoCardClean">
              <img src="/images/home/brand-3.jpg" alt="Brand photo 3" />
            </div>
          </div>

<div className="ts-divider" />

          <Card title="Про ціну та оплату">
            <div style={{ lineHeight: 1.75 }}>
              <strong>Ціна товару — як у магазині</strong><br/>
              Ви оплачуєте лише: вартість товару, сервіс, доставку.<br/>
              <strong>Без націнок і прихованих відсотків.</strong>
            </div>
          </Card>

          <div className="ts-divider" />

          <Card title="Магазини">
            <div style={{ color: "rgba(47,42,38,.74)", lineHeight: 1.7 }}>
              Ми працюємо з перевіреними шведськими брендами та торговими мережами.
            </div>
            <div className="ts-btnRow">
              <Button href="/stores" variant="ghost">Переглянути всі магазини</Button>
            </div>
          </Card>

          <div className="ts-divider" />

          <Card title="Як це працює">
            <div style={{ display: "grid", gap: 8, lineHeight: 1.7 }}>
              <div>1) Ви обираєте магазин і товар</div>
              <div>2) Ми купуємо його в Швеції</div>
              <div>3) Доставляємо вам додому</div>
              <div style={{ color: "rgba(47,42,38,.62)" }}>Без зайвих дій з вашого боку.</div>
            </div>
          </Card>
        </div>
      </Container>
    </div>
  );
}
