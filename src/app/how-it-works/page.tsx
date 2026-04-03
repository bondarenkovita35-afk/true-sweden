import Container from "../../components/site/Container";
import Card from "../../components/ui/Card";
import { Snowflake, Flower, Sun, Leaf, Tag } from "lucide-react";

const goldIcon = {
  color: "#C6A769",
  width: 22,
  height: 22
};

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


          <Card title="Коли у Швеції найбільші знижки">
            <div style={{ display: "grid", gap: 18, lineHeight: 1.7 }}>

              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <Snowflake style={goldIcon} />
                <div>
                  <strong>Зимові розпродажі</strong><br/>
                  26 грудня — кінець січня<br/>
                  Знижки: <strong>до 70–80%</strong>
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <Flower style={goldIcon} />
                <div>
                  <strong>Весняні mid-season sale</strong><br/>
                  Березень — квітень<br/>
                  Знижки: <strong>20–40%</strong>
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <Sun style={goldIcon} />
                <div>
                  <strong>Літні розпродажі</strong><br/>
                  Кінець червня — липень<br/>
                  Знижки: <strong>до 70–80%</strong>
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <Leaf style={goldIcon} />
                <div>
                  <strong>Осінні mid-season sale</strong><br/>
                  Вересень — жовтень<br/>
                  Знижки: <strong>20–40%</strong>
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <Tag style={goldIcon} />
                <div>
                  <strong>Black Friday</strong><br/>
                  Кінець листопада<br/>
                  Знижки: <strong>до 50%</strong>
                </div>
              </div>

              <div style={{ color: "rgba(47,42,38,.62)", marginTop: 8 }}>
                У Швеції сезонні розпродажі відбуваються кілька разів на рік.
                Під час фінального етапу знижки на брендовий одяг можуть досягати <strong>до 80%</strong>.
              </div>

            </div>
          </Card>

        </div>
      </Container>
    </div>
  );
}