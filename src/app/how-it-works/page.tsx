import Container from "../../components/site/Container";
import Card from "../../components/ui/Card";

export default function HowItWorksPage() {
  return (
    <div className="ts-page ts-home">
      <Container>
        <div className="ts-shell">
          <Card title="Як це працює">
            <div style={{ display: "grid", gap: 10, lineHeight: 1.75 }}>
              <div><strong>1)</strong> Ви обираєте магазин і товар</div>
              <div><strong>2)</strong> Додаєте посилання у форму замовлення</div>
              <div><strong>3)</strong> Ми купуємо у Швеції та перевіряємо перед відправкою</div>
              <div><strong>4)</strong> Доставляємо в Україну (Нова Пошта)</div>
              <div style={{ color: "rgba(47,42,38,.62)" }}>
                Усе прозоро: ціна товару — як у магазині. Ви оплачуєте лише сервіс і доставку.
              </div>
            </div>
          </Card>
        </div>
      </Container>
    </div>
  );
}
