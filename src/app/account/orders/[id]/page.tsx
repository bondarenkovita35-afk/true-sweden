"use client";
import OrderProgress from "../../../../components/order/OrderProgress";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import { PaymentClaimButton } from "@/components/PaymentClaimButton";
import { getManualPaymentDetails, isManualPaymentConfigured } from "@/lib/manualPayment";

type Order = any;

function statusUa(s: string){
  const map: Record<string,string> = {
    PROCESSING:"Обробляється",
    AWAITING_PAYMENT:"Очікує оплату",
    PAID:"Оплачено",
    PURCHASED:"Куплено",
    SHIPPED:"Відправлено",
    DELIVERED:"Доставлено",
    CANCELLED:"Скасовано",
  };
  return map[s] || s;
}

function paymentUa(s: string){
  const map: Record<string,string> = { UNPAID:"Не оплачено", PAID:"Оплачено" };
  return map[s] || s;
}

function returnUa(s: string){
  const map: Record<string,string> = {
    REQUESTED:"Запит на повернення",
    APPROVED:"Повернення підтверджено",
    RETURN_LABEL_SENT:"Етикетка/інструкція відправлена",
    IN_TRANSIT:"В дорозі",
    RECEIVED:"Отримано нами",
    REFUNDED:"Повернення коштів виконано",
    CANCELLED:"Скасовано",
  };
  return map[s] || s;
}

function eventUa(e: any){
  if(!e) return "";
  if(e.type === "STATUS") return "Статус";
  if(e.type === "PAYMENT") return "Оплата";
  if(e.type === "TRACKING") return "Трек";
  if(e.type === "NOTE") return "Нотатка";
  if(e.type === "RETURN") return "Повернення";
  return String(e.type || "Подія");
}


export default function OrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [manualMode, setManualMode] = useState(false);

  const manual = getManualPaymentDetails();
  const manualConfigured = isManualPaymentConfigured();

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(`/api/orders/${id}`, { method: "GET" });
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          setError(data?.error || `HTTP_${res.status}`);
          setOrder(null);
          return;
        }

        setOrder(data.order || null);
      } catch (e: any) {
        setError("network_error");
        setOrder(null);
      } finally {
        setLoading(false);
      }
    };

    if (id) run();
  }, [id]);

  return (
    <div className="ts-page ts-stores">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <div className="ts-btnRow" style={{ marginBottom: 12 }}>
            <Link className="ts-btn ts-btnGhost" href="/account">
              ← Назад в кабінет
            </Link>
          </div>

          <h1 className="ts-h2">Деталі замовлення</h1>
          <p className="ts-muted" style={{ marginTop: 6 }}>
            ID: {String(id || "").slice(0, 8)}
          </p>

          {loading ? <div className="ts-empty">Завантаження...</div> : null}

          {!loading && error ? (
            <div className="ts-empty">
              ❌ Помилка: <b>{error}</b>
              <div style={{ marginTop: 10 }}>
                <Link className="ts-link" href="/account">
                  Повернутись →
                </Link>
              </div>
            </div>
          ) : null}

          {!loading && !error && !order ? (
            <div className="ts-empty">Замовлення не знайдено</div>
          ) : null}

          {!loading && !error && order ? (
            <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
              <div className="ts-cartMeta">
                <span>
                  <b>Статус:</b> {statusUa(String(order.status))}
                </span>
                <span>
                  <b>Оплата:</b> {paymentUa(String(order.paymentStatus))}
                </span>
                <span>
                  <b>Сума:</b> {order.totalSek?.toLocaleString("uk-UA")} kr
                </span>
                <span>
                  <b>Мито:</b> {order.dutySek?.toLocaleString("uk-UA")} kr
                </span>
                <span>
                  <b>Вага:</b> {Number(order.weightKg || 0).toFixed(1)} кг
                </span>
                <span>
                  <b>НП:</b> {order.npBranch || "-"}
                </span>
                <span>
                  <b>Створено:</b>{" "}
                  {order.createdAt
                    ? new Date(order.createdAt).toLocaleString("uk-UA")
                    : "-"}
                </span>
              </div>

              {String(order.paymentStatus) !== "PAID" ? (
                <div className="ts-card" style={{ padding: 12, display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontWeight: 900 }}>Оплата замовлення</div>
                    <div className="ts-muted" style={{ fontSize: 13, marginTop: 4 }}>
                      {manualMode
                        ? "Оплата через платіжний шлюз тимчасово недоступна. Оплатіть переказом на карту/IBAN та натисніть «Я оплатив(ла)»."
                        : "Ви можете оплатити онлайн карткою. Після оплати статус зміниться автоматично."}
                    </div>
                  </div>
                  {!manualMode ? (
                    <button
                      className="ts-btn ts-btnPrimary"
                      disabled={paying}
                      onClick={async () => {
                        try {
                          setPaying(true);
                          const res = await fetch(`/api/stripe/checkout`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ orderId: id }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok) {
                            const code = data?.errorObject?.code || data?.error;
                            if (code === "stripe_not_configured") {
                              setManualMode(true);
                              return;
                            }
                            alert(data?.error || `HTTP_${res.status}`);
                            return;
                          }
                          const url = data?.url;
                          if (url) window.location.href = url;
                          else alert("Не вдалося отримати посилання на оплату");
                        } catch {
                          alert("Помилка мережі");
                        } finally {
                          setPaying(false);
                        }
                      }}
                    >
                      {paying ? "Відкриваю оплату…" : "Оплатити карткою"}
                    </button>
                  ) : manualConfigured ? (
                    <div style={{ display: "grid", gap: 8, minWidth: 280 }}>
                      <div className="ts-card" style={{ padding: 10 }}>
                        <div style={{ fontWeight: 800, marginBottom: 6 }}>Реквізити для оплати</div>
                        <div style={{ fontSize: 13, display: "grid", gap: 4 }}>
                          <div>
                            <b>Сума:</b> {Number(order.totalUah || 0).toLocaleString("uk-UA")} UAH (≈ {Number(order.totalSek || 0).toLocaleString("uk-UA")} kr)
                          </div>
                          <div>
                            <b>Отримувач:</b> {manual.recipientName || "-"}
                          </div>
                          <div>
                            <b>Банк:</b> {manual.bankName || "-"}
                          </div>
                          {manual.cardNumber ? (
                            <div>
                              <b>Карта:</b> {manual.cardNumber}
                            </div>
                          ) : null}
                          {manual.iban ? (
                            <div>
                              <b>IBAN:</b> {manual.iban}
                            </div>
                          ) : null}
                          <div>
                            <b>Коментар:</b> {manual.noteTemplate.replace("{{orderNo}}", String(order.orderNo || ""))}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <PaymentClaimButton orderId={String(order.id)} />
                      </div>
                    </div>
                  ) : (
                    <div className="ts-muted" style={{ fontSize: 13 }}>
                      Manual payment is not configured.
                    </div>
                  )}
                </div>
              ) : null}

              <div className="ts-divider" />

              <div>
                <h3 className="ts-h3" style={{ marginBottom: 8 }}>Історія замовлення</h3>
                {!order.events || order.events.length === 0 ? (
                  <div className="ts-empty">Поки що подій немає.</div>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {order.events.map((ev: any) => (
                      <div key={ev.id} className="ts-card" style={{ padding: 10 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                          <div style={{ fontWeight: 800 }}>{eventUa(ev)}</div>
                          <div className="ts-muted" style={{ fontSize: 12 }}>
                            {ev.createdAt ? new Date(ev.createdAt).toLocaleString("uk-UA") : ""}
                          </div>
                        </div>
                        <div style={{ marginTop: 6, fontSize: 13, whiteSpace: "pre-wrap" }}>{String(ev.message || "")}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="ts-divider" />

              <div>
                <h3 className="ts-h3" style={{ marginBottom: 8 }}>Повернення</h3>
                {!order.returnRequest ? (
                  <div className="ts-card" style={{ padding: 12 }}>
                    <div className="ts-muted" style={{ marginBottom: 10 }}>
                      Якщо товар не підійшов — ви можете запросити повернення. Послуга повернення платна: <b>20€</b>.
                    </div>
                    <button
                      className="ts-btn ts-btnPrimary"
                      onClick={async () => {
                        try {
                          const reason = window.prompt("Причина повернення (необов'язково):") || "";
                          const res = await fetch(`/api/orders/${id}/return`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ reason }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok) {
                            alert(data?.error || `HTTP_${res.status}`);
                            return;
                          }
                          const r2 = await fetch(`/api/orders/${id}`);
                          const d2 = await r2.json().catch(() => ({}));
                          setOrder(d2.order || null);
                          alert("Запит на повернення створено. Ми зв'яжемось з вами з інструкціями.");
                        } catch {
                          alert("Помилка мережі");
                        }
                      }}
                    >
                      Запросити повернення (20€)
                    </button>
                  </div>
                ) : (
                  <div className="ts-card" style={{ padding: 12 }}>
                    <div style={{ display: "grid", gap: 6 }}>
                      <div><b>Статус:</b> {returnUa(String(order.returnRequest.status))}</div>
                      <div><b>Вартість:</b> {order.returnRequest.feeEur}€</div>
                      <div><b>Оплачено:</b> {order.returnRequest.feePaid ? "так" : "ні"}</div>
                      {order.returnRequest.adminNote ? (
                        <div className="ts-muted" style={{ whiteSpace: "pre-wrap" }}>{String(order.returnRequest.adminNote)}</div>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <h3 className="ts-h3" style={{ marginBottom: 8 }}>
                  Товари
                </h3>

                {!order.items || order.items.length === 0 ? (
                  <div className="ts-empty">Немає позицій</div>
                ) : (
                  <div style={{ display: "grid", gap: 10 }}>
                    {order.items.map((it: any) => (
                      <div key={it.id} className="ts-cartItem">
                        <div className="ts-cartMain">
                          <div style={{ fontWeight: 700 }}>
                            {it.qty} × {it.unitPriceSek} kr
                          </div>
                          <div className="ts-muted" style={{ fontSize: 13 }}>
                            Вага: {it.unitWeightKg} кг
                            {it.size ? ` • Розмір: ${it.size}` : ""}
                            {it.color ? ` • Колір: ${it.color}` : ""}
                          </div>
                          <div style={{ marginTop: 6 }}>
                            <a className="ts-link" href={it.url} target="_blank">
                              Відкрити посилання →
                            </a>
                          </div>
                          {it.note ? (
                            <div className="ts-muted" style={{ marginTop: 6 }}>
                              Примітка: {it.note}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
