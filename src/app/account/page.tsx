"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { clearAllOrderStorage } from "@/lib/orderStorage";

type Order = any;

const UA_ORDER_STATUS: Record<string, string> = {
  PROCESSING: "Обробляється",
  AWAITING_PAYMENT: "Очікує оплату",
  PAID: "Оплачено",
  PURCHASED: "Куплено",
  SHIPPED: "Відправлено",
  DELIVERED: "Доставлено",
  CANCELLED: "Скасовано",
};

const UA_PAYMENT_STATUS: Record<string, string> = {
  UNPAID: "Не оплачено",
  PAID: "Оплачено",
};

function orderStatusLabel(s: any) {
  return UA_ORDER_STATUS[String(s)] ?? String(s ?? "-");
}

function paymentStatusLabel(s: any) {
  return UA_PAYMENT_STATUS[String(s)] ?? String(s ?? "-");
}

function orderStatusStyle(s: any) {
  const val = String(s);
  if (val === "PROCESSING") return { background: "#FFF4E5", color: "#A15C00" };
  if (val === "AWAITING_PAYMENT") return { background: "#FFF0F6", color: "#9B1C5A" };
  if (val === "PAID") return { background: "#E7F8EF", color: "#0A7B3E" };
  if (val === "PURCHASED") return { background: "#E7F0FF", color: "#1E40AF" };
  if (val === "SHIPPED") return { background: "#EEF2FF", color: "#4338CA" };
  if (val === "DELIVERED") return { background: "#ECFDF3", color: "#067647" };
  if (val === "CANCELLED") return { background: "#FDEAEA", color: "#A10000" };
  return { background: "#F3F3F3", color: "#555" };
}

function paymentStatusStyle(s: any) {
  const val = String(s);
  if (val === "PAID") return { background: "#E7F8EF", color: "#0A7B3E" };
  if (val === "UNPAID") return { background: "#FDEAEA", color: "#A10000" };
  return { background: "#F3F3F3", color: "#555" };
}

export default function AccountPage() {
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "info@truesweden.co";
  const [user, setUser] = useState<any>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // 🔐 Change password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passMsg, setPassMsg] = useState<string | null>(null);

  async function load() {
    setLoading(true);

    const me = await fetch("/api/auth/me")
      .then((r) => r.json())
      .catch(() => ({ user: null }));
    setUser(me.user);

    const res = await fetch("/api/orders/my");
    const data = await res.json().catch(() => ({ orders: [] }));
    if (res.ok) setOrders(data.orders || []);

    setLoading(false);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    clearAllOrderStorage();
    location.href = "/";
  }

  const changePassword = async () => {
    setPassMsg(null);

    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPassMsg(data?.error || "error");
      return;
    }

    setPassMsg("Пароль змінено");
    setCurrentPassword("");
    setNewPassword("");
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="ts-page ts-stores">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h1">Мій кабінет</h1>
          <p className="ts-lead">Тут ви бачите історію та статус замовлень.</p>

          <div className="ts-btnRow" style={{ marginTop: 12 }}>
            <Link className="ts-btn ts-btnPrimary" href="/order">
              ← До замовлення
            </Link>
            <button className="ts-btn ts-btnGhost" onClick={logout} type="button">
              Вийти
            </button>
          </div>
        </div>

        <div className="ts-divider" />

        <div className="ts-card ts-section">
          <h2 className="ts-h2">Підтримка</h2>
          <div style={{ marginTop: 10, lineHeight: 1.8, color: "rgba(47,42,38,.78)" }}>
            Email: <a href={`mailto:${contactEmail}`} style={{ textDecoration: "underline" }}>{contactEmail}</a>
            <div style={{ fontSize: 12, opacity: 0.75, marginTop: 6 }}>
              Також дивіться <Link href="/messages" style={{ textDecoration: "underline" }}>Повідомлення</Link> — там історія подій по замовленням.
            </div>
          </div>
        </div>

        <div className="ts-divider" />

        <div className="ts-card ts-section">
          <h2 className="ts-h2">Профіль</h2>
          {user ? (
            <div style={{ marginTop: 10, color: "rgba(47,42,38,.78)", lineHeight: 1.8 }}>
              <div>
                <b>
                  {user.firstName} {user.lastName}
                </b>
              </div>
              <div>{user.email}</div>
              <div style={{ fontSize: 12, color: "rgba(47,42,38,.55)" }}>Роль: {user.role}</div>
            </div>
          ) : (
            <div className="ts-empty">Не вдалося завантажити профіль</div>
          )}
        </div>

        <div className="ts-divider" />

        <div className="ts-card ts-section">
          <h2 className="ts-h2">Зміна пароля</h2>

          <input
            type="password"
            placeholder="Поточний пароль"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="ts-input"
          />

          <input
            type="password"
            placeholder="Новий пароль"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="ts-input"
            style={{ marginTop: 8 }}
          />

          <button className="ts-btn ts-btnPrimary" type="button" style={{ marginTop: 12 }} onClick={changePassword}>
            Змінити пароль
          </button>

          {passMsg ? (
            <p style={{ marginTop: 8 }} className="ts-muted">
              {passMsg}
            </p>
          ) : null}
        </div>

        <div className="ts-divider" />

        <div className="ts-card ts-section">
          <h2 className="ts-h2">Мої замовлення</h2>

          {loading ? (
            <div className="ts-empty">Завантаження...</div>
          ) : orders.length === 0 ? (
            <div className="ts-empty">Поки що замовлень немає.</div>
          ) : (
            <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
              {orders.map((o: any) => (
                <div key={o.id} className="ts-cartItem">
                  <div className="ts-cartMain">
                    <div style={{ fontWeight: 700, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <span>#{String(o.id).slice(0, 8)}</span>

                      <span
                        style={{
                          padding: "4px 8px",
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 600,
                          ...orderStatusStyle(o.status),
                        }}
                      >
                        {orderStatusLabel(o.status)}
                      </span>

                      <span
                        style={{
                          padding: "4px 8px",
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 600,
                          ...paymentStatusStyle(o.paymentStatus),
                        }}
                      >
                        {paymentStatusLabel(o.paymentStatus)}
                      </span>
                    </div>

                    <div className="ts-cartMeta">
                      <span>Сума: {o.totalSek?.toLocaleString("uk-UA")} kr</span>
                      <span>Мито: {o.dutySek?.toLocaleString("uk-UA")} kr</span>
                      <span>Вага: {Number(o.weightKg || 0).toFixed(1)} кг</span>
                      <span>НП: {o.npBranch || "-"}</span>
                      <span>{new Date(o.createdAt).toLocaleString("uk-UA")}</span>
                    </div>

                    <div style={{ marginTop: 8 }}>
                      <Link href={`/account/orders/${o.id}`} className="ts-link">
                        Деталі →
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
