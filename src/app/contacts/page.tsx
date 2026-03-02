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
              <a className="ts-storeLink" href="https://t.me/" target="_blank" rel="noreferrer">
                <span className="ts-storeDot" /> Telegram
              </a>
              <a className="ts-storeLink" href="https://wa.me/" target="_blank" rel="noreferrer">
                <span className="ts-storeDot" /> WhatsApp
              </a>
              <a className="ts-storeLink" href={`mailto:${contactEmail}`}>
                <span className="ts-storeDot" /> {contactEmail}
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
