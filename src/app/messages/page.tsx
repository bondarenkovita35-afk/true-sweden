"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type MsgEvent = {
  id: string;
  type: string;
  message: string;
  createdAt: string;

  // ✅ вместо createdBy
  actorId?: string | null;
  actorEmail?: string | null;

  order: {
    id: string;
    publicNumber: string;
    status: string;
    createdAt: string;
  };
};

export default function MessagesPage() {
  const [events, setEvents] = useState<MsgEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const grouped = useMemo(() => {
    const map = new Map<string, MsgEvent[]>();
    for (const e of events) {
      const arr = map.get(e.order.id) || [];
      arr.push(e);
      map.set(e.order.id, arr);
    }
    return Array.from(map.entries()).map(([orderId, evs]) => ({
      orderId,
      order: evs[0].order,
      events: evs,
    }));
  }, [events]);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/messages", { cache: "no-store" });
        if (!r.ok) throw new Error("Failed");
        const data = await r.json();
        setEvents(data.events || []);
      } catch {
        setEvents([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <main style={{ maxWidth: 980, margin: "0 auto", padding: "24px 16px" }}>
      <h1 style={{ fontSize: 44, margin: "8px 0 8px" }}>Повідомлення</h1>
      <p style={{ opacity: 0.75, marginTop: 0 }}>
        Тут історія подій: замовлення, статуси, повернення та повідомлення від менеджера.
      </p>

      <div style={{ display: "flex", gap: 10, margin: "14px 0 22px" }}>
        <Link className="btn" href="/order">
          ← До оформлення
        </Link>
        <Link className="btn" href="/order-status">
          Статус замовлення
        </Link>
      </div>

      {loading ? (
        <div className="card" style={{ padding: 16 }}>
          Завантаження…
        </div>
      ) : grouped.length === 0 ? (
        <div className="card" style={{ padding: 16 }}>
          Поки що повідомлень немає.
        </div>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {grouped.map((g) => (
            <div key={g.orderId} className="card" style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 700 }}>Замовлення #{g.order.publicNumber}</div>
                  <div style={{ opacity: 0.7, fontSize: 13 }}>
                    Поточний статус: <b>{g.order.status}</b>
                  </div>
                </div>
                <Link className="btn" href={`/account/orders/${g.orderId}`}>
                  Відкрити
                </Link>
              </div>

              <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
                {g.events.slice(0, 8).map((e) => {
                  const isAdmin = (e.actorEmail || "").includes("admin");
                  // или если у тебя есть actorId для админа — можно по роли, но сейчас делаем просто
                  return (
                    <div
                      key={e.id}
                      style={{ borderTop: "1px solid rgba(0,0,0,0.06)", paddingTop: 8 }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                        <div style={{ fontWeight: 600 }}>
                          {labelForType(e.type)}
                          {isAdmin ? " (менеджер)" : ""}
                        </div>
                        <div style={{ opacity: 0.7, fontSize: 12 }}>
                          {new Date(e.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <div style={{ opacity: 0.85 }}>{e.message}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card" style={{ padding: 16, marginTop: 18 }}>
        <h3 style={{ marginTop: 0 }}>Email (опційно)</h3>
        <div style={{ opacity: 0.8 }}>
          Якщо налаштувати SMTP, події будуть дублюватися листом. Навіть без оплати.
        </div>
      </div>
    </main>
  );
}

function labelForType(type: string) {
  const map: Record<string, string> = {
    PAYMENT: "Оплата",
    NOTE: "Повідомлення",
    SYSTEM: "Система",
    STATUS: "Статус",
    CREATED: "Створено",
    STATUS_CHANGED: "Статус оновлено",
    WAITING_PAYMENT: "Очікує оплату",
    PAID: "Оплачено",
    PURCHASED: "Закуплено",
    SHIPPED: "Відправлено",
    DELIVERED: "Доставлено",
    RETURN_REQUESTED: "Повернення: запит",
    RETURN_APPROVED: "Повернення: схвалено",
    RETURN_REJECTED: "Повернення: відхилено",
    RETURN_LABEL_SENT: "Повернення: інструкція",
    RETURN_RECEIVED: "Повернення: отримано",
    RETURN_REFUNDED: "Повернення: повернено кошти",
    RETURN_CLOSED: "Повернення: закрито",
  };
  return map[type] || type;
}
