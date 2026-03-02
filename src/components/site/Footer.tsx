"use client";
import Link from "next/link";
import Container from "./Container";

export default function Footer(){
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "info@truesweden.co";
  return (
    <footer className="ts-footer">
      <Container>
        <div className="ts-shell">
          <div className="ts-footerGrid">
            <div>
              <div style={{display:"grid",gap:8}}>
                <div>
                  <div style={{ fontWeight: 650, marginBottom: 6 }}>True Sweden</div>
                  <div className="ts-footerSmall" style={{ opacity: 0.9 }}>
                    Підтримка та контакти: <Link href="/contacts">відкрити сторінку</Link>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4>Юридична інформація</h4>
              <div style={{display:"grid",gap:8}}>
                <Link href="/legal/privacy">Політика конфіденційності</Link>
                <Link href="/legal/terms">Умови користування</Link>
                <Link href="/contacts">Контакти</Link>
              </div>
              <div className="ts-footerSmall" style={{marginTop:14}}>
                Дизайн і розробка сайту{" "}
                <a
                  className="ts-footerCreditLink"
                  href="https://bondarenkovita35-afk.github.io/vs-litecode-studio/"
                  target="_blank"
                  rel="noreferrer"
                >
                  VS LiteCode Studio
                </a>
              </div>
            </div>
          </div>

          <div className="ts-footerSmall" style={{marginTop:14}}>
            © {new Date().getFullYear()} True Sweden
          </div>
        </div>
      </Container>
    </footer>
  );
}
