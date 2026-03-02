import "../globals.css";
import Link from "next/link";
import { requireAdmin } from "../../lib/requireAdmin";
import AdminLogoutButton from "../../components/admin/AdminLogoutButton";

const NAV = [
  { label: "Панель", href: "/admin" },
  { label: "Заказы", href: "/admin/orders" },
  { label: "Пользователи", href: "/admin/users" },
  { label: "Магазины", href: "/admin/shops" },
  { label: "Аналитика", href: "/admin/analytics" },
  { label: "Настройки", href: "/admin/settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();

  return (
    <div className="ts-wrap">
      <div className="ts-container" style={{ paddingTop: 14 }}>
        <div className="ts-shell" style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 14 }}>
          <aside className="ts-card ts-section" style={{ padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <div>
                <div style={{ fontWeight: 850, letterSpacing: ".18em" }}>ADMIN</div>
                <div style={{ fontSize: 12, color: "rgba(47,42,38,.62)", marginTop: 6 }}>{me.email}</div>
              </div>
              <AdminLogoutButton />
            </div>

            <div className="ts-divider" />
            <nav style={{ display: "grid", gap: 10 }}>
              {NAV.map((i) => (
                <Link key={i.href} href={i.href} className="ts-storeLink">
                  <span className="ts-storeDot" /> {i.label}
                </Link>
              ))}
            </nav>

            <div className="ts-divider" />
            <Link href="/" className="ts-storeLink">
              <span className="ts-storeDot" /> На сайт
            </Link>
          </aside>

          <section className="ts-card ts-section">{children}</section>
        </div>
      </div>
    </div>
  );
}