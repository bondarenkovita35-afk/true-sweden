import Container from "../../components/site/Container";
import Card from "../../components/ui/Card";
import Link from "next/link";
import ContactForm from "../../components/site/ContactForm";

export default function ContactsPage() {
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "info@truesweden.co";

  return (
    <div className="ts-page ts-home">
      <Container>
        <div className="ts-shell">
          <Card title="Контакти">
            <div style={{ lineHeight: 1.75 }}>Оберіть зручний канал зв’язку:</div>
            <div className="ts-divider" />
            <div style={{ display: "grid", gap: 10 }}>
              <a className="ts-storeLink" href="https://t.me/true_sweden" target="_blank" rel="noreferrer">
                <span className="ts-storeDot" /> Telegram
              </a>
                <a
                className="ts-storeLink"
                href="https://wa.me/380971964120?text=%D0%9F%D1%80%D0%B8%D0%B2%D1%96%D1%82%20%D1%85%D0%BE%D1%87%D1%83%20%D0%B7%D0%B0%D0%BC%D0%BE%D0%B2%D0%B8%D1%82%D0%B8"
                target="_blank"
                rel="noreferrer">
                <span className="ts-storeDot" /> WhatsApp
                </a>
            </div>

            <div className="ts-divider" />

            <div style={{ lineHeight: 1.75, opacity: 0.9 }}>
              Підтримка (інфо): <Link href="/faq">FAQ</Link> · <Link href="/legal/privacy">Політика конфіденційності</Link> ·{" "}
              <Link href="/legal/terms">Умови користування</Link>
            </div>

            <div className="ts-divider" />

            <div>
              <div style={{ fontWeight: 600, marginBottom: 10 }}>Написати нам</div>
              <ContactForm />
            </div>
          </Card>
        </div>
      </Container>
    </div>
  );
}
