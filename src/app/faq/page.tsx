"use client";

import Container from "../../components/site/Container";
import Card from "../../components/ui/Card";
import FAQItem from "../../components/faq/FAQItem";
import FAQ_DATA from "../../data/faq";

export default function FAQPage() {
  return (
    <div className="ts-page ts-stores">
      <Container>
        <div className="ts-shell">
          <div className="ts-card ts-section">
            <h1 className="ts-h1">FAQ</h1>
            <p className="ts-lead">
              Відповіді на найпоширеніші питання про сервіс True Sweden
            </p>
          </div>

          <div className="ts-divider" />

          {FAQ_DATA.map((section: any) => (
            <Card key={section.title} title={section.title}>
              <div style={{ display: "grid", gap: 14 }}>
                {section.items.map((item: any, i: number) => (
                  <FAQItem
                    key={i}
                    question={item.q}
                    answer={item.a}
                  />
                ))}
              </div>
            </Card>
          ))}
        </div>
      </Container>
    </div>
  );
}
