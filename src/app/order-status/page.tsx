"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Order = any;

const UA_ORDER_STATUS: Record<string, string> = {
  PENDING: "Очікується",
  COMPLETED: "Виконано",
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

function Step({ title, active, done }: { title: string; active?: boolean; done?: boolean }) {
  return (
    <div
      style={{
        padding: "10px 12px",
        borderRadius: 12,
        border: "1px solid rgba(47,42,38,.14)",
        background: done ? "rgba(10,123,62,.08)" : active ? "rgba(161,92,0,.08)" : "rgba(0,0,0,.02)",
        fontWeight: 600,
        fontSize: 14,
      }}
    >
      {done ? "✅ " : active ? "⏳ " : "• "}
      {title}
    </div>
  );
}

function fmt(dt: any) {
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString();
}

function typeToLabel(t: string) {
  const m: Record<string, string> = {
    CREATED: "Створено",
    WAITING_PAYMENT: "Очікує оплати",
    PURCHASED: "Куплено",
    OUT_OF_STOCK: "Немає в наявності",
    SHIPPED: "Відправлено",
    DELIVERED: "Доставлено",
    RETURN_REQUESTED: "Запит на повернення",
    RETURN_APPROVED: "Повернення схвалено",
    RETURN_REJECTED: "Повернення відхилено",
    RETURN_LABEL_SENT: "Інструкція по поверненню",
    RETURNED: "Повернення отримано",
    REFUNDED: "Повернення коштів",
    CLOSED: "Закрито",
    NOTE: "Повідомлення",
  };
  return m[t] || t;
}

function iconForType(t: string) {
  if (t.includes("PAY")) return "💳";
  if (t.includes("PURCHASE")) return "🛒";
  if (t.includes("SHIP")) return "📦";
  if (t.includes("DELIVER")) return "✅";
  if (t.includes("RETURN")) return "↩️";
  if (t.includes("OUT")) return "❌";
  if (t.includes("NOTE")) return "💬";
  return "•";
}

export default function OrderStatusPage() {
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        setError(null);

        // Берём последний заказ пользователя
        const res = await fetch("/api/orders/my");
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          setError(data?.error || `HTTP_${res.status}`);
          setOrder(null);
          return;
        }

        const first = (data.orders || [])[0] || null;
        setOrder(first);
      } catch {
        setError("network_error");
        setOrder(null);
      } finally {
        setLoading(false);
      }
    };

    run();
  }, []);

  const isPaid = String(order?.paymentStatus) === "PAID";
  const isCompleted = String(order?.status) === "COMPLETED";
  const isCancelled = String(order?.status) === "CANCELLED";
  const isPending = String(order?.status) === "PENDING";

  return (
    <div className="ts-page ts-stores">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h1">Статус замовлення</h1>
          <p className="ts-lead">
            Тут буде відстеження: прийнято → оплата → виконано.
          </p>

          <div className="ts-btnRow" style={{ marginTop: 12 }}>
            <Link className="ts-btn ts-btnPrimary" href="/account">
              ← Мій кабінет
            </Link>
            <Link className="ts-btn ts-btnGhost" href="/order">
              До оформлення
            </Link>
          </div>
        </div>

        <div className="ts-divider" />

        <div className="ts-card ts-section">
          <h2 className="ts-h2">Трекер</h2>

          {loading ? <div className="ts-empty">Завантаження...</div> : null}

          {!loading && error ? (
            <div className="ts-empty">
              ❌ Помилка: <b>{error}</b>
              <div style={{ marginTop: 10 }}>
                Якщо ти не увійшла — спочатку{" "}
                <Link className="ts-link" href="/login">
                  увійди →
                </Link>
              </div>
            </div>
          ) : null}

          {!loading && !error && !order ? (
            <div className="ts-empty">
              Немає замовлень. Спочатку оформи замовлення на сторінці{" "}
              <Link className="ts-link" href="/order">
                Замовлення →
              </Link>
            </div>
          ) : null}

          {!loading && !error && order ? (
            <>
              <div style={{ fontWeight: 800, marginTop: 10 }}>
                #{order.id.slice(0, 8)} • {orderStatusLabel(order.status)} • {paymentStatusLabel(order.paymentStatus)}
              </div>

              <div className="ts-cartMeta" style={{ marginTop: 8 }}>
                <span>Сума: {order.totalSek?.toLocaleString("uk-UA")} kr</span>
                <span>Мито: {order.dutySek?.toLocaleString("uk-UA")} kr</span>
                <span>Вага: {Number(order.weightKg || 0).toFixed(1)} кг</span>
                <span>НП: {order.npBranch || "-"}</span>
                {order.trackingNumber ? (
                <div style={{ marginTop: 10, fontWeight: 700 }}>
                Трек-номер: <span style={{ fontWeight: 800 }}>{order.trackingNumber}</span>
                </div>
                ) : null}

              </div>

              <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
              <Step title="Замовлення прийнято" done />

              <Step
              title="Оплата"
              done={isPaid}
              active={!isPaid && !isCancelled}
              />

              <Step
              title="Виконано (покупка/збір)"
              done={isCompleted}
              active={isPaid && isPending}
              />

              <Step
              title="Відправлено"
              done={!!order.trackingNumber || !!order.shippedAt}
              active={isCompleted && !order.trackingNumber && !order.shippedAt && !isCancelled}
              />

              <Step
              title="Отримано"
              done={!!order.deliveredAt}
              active={(!!order.trackingNumber || !!order.shippedAt) && !order.deliveredAt && !isCancelled}
              />

              <Step title="Скасовано" done={isCancelled} />
              </div>


              <div style={{ marginTop: 14 }}>
                <Link className="ts-link" href={`/account/orders/${order.id}`}>
                  Відкрити деталі →
                </Link>
              </div>

              {order.events?.length ? (
                <div className="ts-card" style={{ marginTop: 14, padding: 14 }}>
                  <div style={{ fontWeight: 800, marginBottom: 8 }}>Timeline</div>
                  <div style={{ position: "relative", paddingLeft: 18 }}>
                    <div
                      style={{
                        position: "absolute",
                        left: 8,
                        top: 6,
                        bottom: 6,
                        width: 1,
                        background: "rgba(0,0,0,0.12)",
                      }}
                    />
                    <div style={{ display: "grid", gap: 10 }}>
                      {order.events.map((e: any) => (
                        <div key={e.id} style={{ position: "relative" }}>
                          <div
                            style={{
                              position: "absolute",
                              left: -2,
                              top: 2,
                              width: 18,
                              height: 18,
                              borderRadius: 999,
                              background: "rgba(255,255,255,0.9)",
                              border: "1px solid rgba(0,0,0,0.12)",
                              display: "grid",
                              placeItems: "center",
                              fontSize: 11,
                            }}
                          >
                            {iconForType(String(e.type))}
                          </div>
                          <div
                            style={{
                              marginLeft: 20,
                              border: "1px solid rgba(0,0,0,0.10)",
                              background: "rgba(255,255,255,0.65)",
                              borderRadius: 12,
                              padding: "10px 12px",
                            }}
                          >
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "baseline" }}>
                              <div style={{ fontWeight: 800 }}>{typeToLabel(String(e.type))}</div>
                              <div className="ts-muted" style={{ fontSize: 12 }}>
                                {fmt(e.createdAt)}{e.createdBy ? ` • ${e.createdBy}` : ""}
                              </div>
                            </div>
                            {e.message ? (
                              <div className="ts-muted" style={{ marginTop: 6 }}>
                                {e.message}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}

              <p className="ts-muted" style={{ marginTop: 12 }}>
                Наступний рівень: додамо “Відправлено / Отримано”, коли введемо поля доставки (trackingNumber, shippedAt, deliveredAt).
              </p>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
