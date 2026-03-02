import "./globals.css";
import Header from "../components/site/Header";
import Footer from "../components/site/Footer";
import Providers from "./providers";
import VisitTracker from "../components/site/VisitTracker";

export const metadata = {
  title: "True Sweden",
  description: "Премііальний сервіс покупок у Швеції з доставкою в Україну.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk">
      <body>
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
