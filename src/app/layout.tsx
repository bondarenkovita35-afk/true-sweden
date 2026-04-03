import "./globals.css";
import Header from "../components/site/Header";
import Footer from "../components/site/Footer";
import Providers from "./providers";
import VisitTracker from "../components/site/VisitTracker";
import Script from "next/script";

export const metadata = {
  title: "True Sweden",
  description: "Премііальний сервіс покупок у Швеції з доставкою в Україну.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk">
      <body>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-3DFJMLM120"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-3DFJMLM120');
          `}
        </Script>

        <Providers>
          <VisitTracker />
          <div className="ts-wrap">
            <Header />
            <main className="ts-main">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}