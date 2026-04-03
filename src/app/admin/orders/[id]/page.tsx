"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

type OrderItem = {
  id: string;
  url: string;
  qty: number;
  unitPriceSek: number;
  unitWeightKg: number;
  size?: string | null;
  color?: string | null;
  note?: string | null;
};

type ReturnRequest = {
  status: string;
  feeEur: number;
  feePaid: boolean;
  reason?: string | null;
  adminNote?: string | null;
};

type Order = {
  id: string;
  orderNo?: number | null;
  createdAt: string;
  updatedAt: string;

  status: "PROCESSING" | "AWAITING_PAYMENT" | "PAID" | "PURCHASED" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  paymentStatus: "UNPAID" | "PAID";

  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  npCity: string;
  npBranch: string;
  comment?: string | null;
  links?: string | null;

  goodsSek: number;
  weightKg: number;
  serviceFeeSek: number;
  shippingSek: number;
  dutySek: number;
  dutyRate: number;
  sekToUsd: number;
  totalSek: number;
  totalUsd: number;

  purchasedAt?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  trackingNumber?: string | null;
  adminNote?: string | null;

  purchaseGoodsSek?: number | null;
  purchaseShippingSek?: number | null;
  purchaseDutySek?: number | null;
  extraFeesSek?: number | null;
  profitSek?: number | null;

  // ВАЖЛИВО: items може не прийти з API → робимо optional
  items?: OrderItem[] | null;

  returnRequest?: ReturnRequest | null;
};

function returnLabelUa(s: string) {
  const map: Record<string, string> = {
    REQUESTED: "Запит на повернення",
    APPROVED: "Повернення підтверджено",
    RETURN_LABEL_SENT: "Етикетка/інструкція відправлена",
    IN_TRANSIT: "В дорозі",
    RECEIVED: "Отримано нами",
    REFUNDED: "Повернення коштів виконано",
    CANCELLED: "Скасовано",
  };
  return map[s] || s;
}

function statusLabelUa(s: string) {
  const map: Record<string, string> = {
    PROCESSING: "Обробляється",
    AWAITING_PAYMENT: "Очікує оплату",
    PAID: "Оплачено",
    PURCHASED: "Куплено",
    SHIPPED: "Відправлено",
    DELIVERED: "Доставлено",
    CANCELLED: "Скасовано",
  };
  return map[s] || s;
}

function money(n: any, digits = 0) {
  const x = Number(n || 0);
  return x.toLocaleString("sv-SE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function isoDateInput(v: string | null | undefined) {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    alert("Скопійовано ✅");
  } catch {
    prompt("Скопіюй повідомлення вручну:", text);
  }
}

export default function AdminOrderDetails() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const [order, setOrder] = useState<Order | null>(null);

  // editable fields
  const [status, setStatus] = useState<Order["status"]>("PROCESSING");
  const [paymentStatus, setPaymentStatus] = useState<Order["paymentStatus"]>("UNPAID");
  const [purchasedAt, setPurchasedAt] = useState<string>("");
  const [shippedAt, setShippedAt] = useState<string>("");
  const [deliveredAt, setDeliveredAt] = useState<string>("");
  const [trackingNumber, setTrackingNumber] = useState<string>("");
  const [adminNote, setAdminNote] = useState<string>("");

  // email to customer
  const [mailSubject, setMailSubject] = useState<string>("");
  const [mailBody, setMailBody] = useState<string>("");
  const [mailSending, setMailSending] = useState<boolean>(false);

  // profit calc
  const [purchaseGoodsSek, setPurchaseGoodsSek] = useState<string>("");
  const [purchaseShippingSek, setPurchaseShippingSek] = useState<string>("");
  const [purchaseDutySek, setPurchaseDutySek] = useState<string>("");
  const [extraFeesSek, setExtraFeesSek] = useState<string>("");

  // returns
  const [retStatus, setRetStatus] = useState<string>("REQUESTED");
  const [retFeeEur, setRetFeeEur] = useState<string>("20");
  const [retFeePaid, setRetFeePaid] = useState<boolean>(false);
  const [retReason, setRetReason] = useState<string>("");
  const [retAdminNote, setRetAdminNote] = useState<string>("");

  const profitPreview = useMemo(() => {
    if (!order) return null;

    const vals = [purchaseGoodsSek, purchaseShippingSek, purchaseDutySek, extraFeesSek]
      .map((v) => (String(v).trim() === "" ? null : Number(v)))
      .filter((v) => v !== null);

    if (vals.length === 0) return null;
    const cost = vals.reduce((a, b) => a + (b as number), 0);
    return Number((order.totalSek - cost).toFixed(2));
  }, [order, purchaseGoodsSek, purchaseShippingSek, purchaseDutySek, extraFeesSek]);

  async function load() {
    if (!id) return;
    setErr(null);
    setOk(null);
    setLoading(true);

    try {
      const res = await fetch(`/api/admin/orders/${id}`, { cache: "no-store" });
      const data = await res.json().catch(() => null);

      if (!res.ok) throw new Error(data?.error || data?.message || "server_error");

      const o: Order = data.order;

      // ✅ гарантуємо, що items завжди масив у UI
      const items = Array.isArray(o.items) ? o.items : [];
      const fixed: Order = { ...o, items };

      setOrder(fixed);

      setStatus(fixed.status);
      setPaymentStatus(fixed.paymentStatus);

      setPurchasedAt(isoDateInput(fixed.purchasedAt || null));
      setShippedAt(isoDateInput(fixed.shippedAt || null));
      setDeliveredAt(isoDateInput(fixed.deliveredAt || null));

      setTrackingNumber(fixed.trackingNumber || "");
      setAdminNote(fixed.adminNote || "");

      setPurchaseGoodsSek(fixed.purchaseGoodsSek == null ? "" : String(fixed.purchaseGoodsSek));
      setPurchaseShippingSek(fixed.purchaseShippingSek == null ? "" : String(fixed.purchaseShippingSek));
      setPurchaseDutySek(fixed.purchaseDutySek == null ? "" : String(fixed.purchaseDutySek));
      setExtraFeesSek(fixed.extraFeesSek == null ? "" : String(fixed.extraFeesSek));

      if (fixed.returnRequest) {
        setRetStatus(String(fixed.returnRequest.status || "REQUESTED"));
        setRetFeeEur(String(fixed.returnRequest.feeEur ?? 20));
        setRetFeePaid(Boolean(fixed.returnRequest.feePaid));
        setRetReason(String(fixed.returnRequest.reason || ""));
        setRetAdminNote(String(fixed.returnRequest.adminNote || ""));
      } else {
        setRetStatus("REQUESTED");
        setRetFeeEur("20");
        setRetFeePaid(false);
        setRetReason("");
        setRetAdminNote("");
      }
    } catch (e: any) {
      setErr(String(e?.message || "Помилка завантаження"));
    } finally {
      setLoading(false);
    }
  }

  async function quickUpdate(patch: any, successMsg: string) {
    if (!id) return;
    setSaving(true);
    setErr(null);
    setOk(null);

    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || data?.message || "server_error");

      setOk(successMsg);
      await load();
    } catch (e: any) {
      setErr(String(e?.message || "Помилка оновлення"));
    } finally {
      setSaving(false);
    }
  }

  async function sendEmailToCustomer() {
    if (!id || !order) return;
    const subject = mailSubject.trim();
    const message = mailBody.trim();

    if (!subject || !message) {
      alert("Заповніть тему і текст листа");
      return;
    }

    setMailSending(true);
    setErr(null);
    setOk(null);

    try {
      const res = await fetch(`/api/admin/orders/${id}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || data?.message || "server_error");

      setOk("Email відправлено клієнту ✅");
      setMailSubject("");
      setMailBody("");
      load();
    } catch (e: any) {
      setErr(String(e?.message || "Помилка email"));
    } finally {
      setMailSending(false);
    }
  }

  async function saveReturn() {
    if (!id) return;
    setSaving(true);
    setErr(null);
    setOk(null);

    try {
      const res = await fetch(`/api/admin/orders/${id}/return`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: retStatus,
          feeEur: Number(retFeeEur || 20),
          feePaid: Boolean(retFeePaid),
          reason: retReason,
          adminNote: retAdminNote,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || data?.message || "server_error");

      setOk("Повернення оновлено ✅");
      await load();
    } catch (e: any) {
      setErr(String(e?.message || "Помилка повернення"));
    } finally {
      setSaving(false);
    }
  }

  async function save() {
    if (!id) return;
    setErr(null);
    setOk(null);
    setSaving(true);

    try {
      const body: any = {
        status,
        paymentStatus,
        purchasedAt: purchasedAt || null,
        shippedAt: shippedAt || null,
        deliveredAt: deliveredAt || null,
        trackingNumber: trackingNumber || null,
        adminNote: adminNote || null,
        purchaseGoodsSek: purchaseGoodsSek.trim() === "" ? null : Number(purchaseGoodsSek),
        purchaseShippingSek: purchaseShippingSek.trim() === "" ? null : Number(purchaseShippingSek),
        purchaseDutySek: purchaseDutySek.trim() === "" ? null : Number(purchaseDutySek),
        extraFeesSek: extraFeesSek.trim() === "" ? null : Number(extraFeesSek),
      };

      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || data?.message || "server_error");

      setOrder((prev) => {
        const o = data.order as Order;
        const items = Array.isArray(o.items) ? o.items : (prev?.items ?? []);
        return { ...o, items };
      });

      setOk("Збережено ✅");
    } catch (e: any) {
      setErr(String(e?.message || "Помилка збереження"));
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) {
    return (
      <div style={{ padding: 18 }}>
        <p className="ts-lead">Завантаження…</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{ padding: 18 }}>
        <div className="ts-alert ts-alert-error">Замовлення не знайдено.</div>
        <div className="ts-divider" />
        <Link className="ts-link" href="/admin/orders">
          ← Назад до списку
        </Link>
      </div>
    );
  }

  const items = Array.isArray(order.items) ? order.items : [];

  return (
    <div style={{ padding: 18 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 className="ts-h1">Замовлення #{order.orderNo ?? "—"}</h1>
          <p className="ts-lead">
            ID: <b>{order.id}</b> · Статус: <b>{statusLabelUa(order.status)}</b>
          </p>
        </div>

        <div className="ts-btnRow">
          <button className="ts-btn ts-btnGhost" onClick={() => router.push("/admin/orders")}>
            ← Список
          </button>
          <button className="ts-btn ts-btnGhost" onClick={load} disabled={saving}>
            Оновити
          </button>
          <button className="ts-btn ts-btnPrimary" onClick={save} disabled={saving}>
            {saving ? "Зберігаю…" : "Зберегти"}
          </button>
        </div>
      </div>

      {err && (
        <div className="ts-alert ts-alert-error" style={{ marginTop: 12 }}>
          {err}
        </div>
      )}
      {ok && (
        <div className="ts-alert" style={{ marginTop: 12 }}>
          {ok}
        </div>
      )}

      <div className="ts-card" style={{ padding: 14, marginTop: 12 }}>
        <h2 className="ts-h2">Швидкі дії</h2>
        <div className="ts-btnRow" style={{ flexWrap: "wrap" }}>
          <button className="ts-btn" onClick={() => window.open(`/admin/orders/${order.id}/print`, "_blank")}>
            🖨️ Друк адреси
          </button>

          <button
            className="ts-btn ts-btnGhost"
            onClick={async () => {
              await quickUpdate({ status: "AWAITING_PAYMENT" }, "Статус: очікує оплату ✅");
              copyText(
                `Вітаю! Замовлення #${order.orderNo ?? "—"} оброблено. Будь ласка, перейдіть до оплати — після оплати ми одразу купуємо та відправляємо.`
              );
            }}
          >
            📩 Оплата
          </button>

          <button
            className="ts-btn ts-btnGhost"
            onClick={() =>
              copyText(
                `На жаль, один/кілька товарів із замовлення #${order.orderNo ?? "—"} зараз недоступні. Будь ласка, надішліть заміну (посилання) або підтвердіть, що можемо скасувати ці позиції.`
              )
            }
          >
            ❌ Немає в наявності
          </button>

          <button
            className="ts-btn ts-btnGhost"
            onClick={async () => {
              await quickUpdate({ status: "SHIPPED" }, "Статус: відправлено ✅");
              copyText(
                `Ваше замовлення #${order.orderNo ?? "—"} відправлено. Трек-номер: ${order.trackingNumber || "(ще не вказано)"}.`
              );
            }}
          >
            🚚 Відправлено
          </button>
        </div>

        <div style={{ marginTop: 10, fontSize: 12, opacity: 0.75 }}>
          Порада: ці кнопки оновлюють статус у системі (клієнт бачить у кабінеті). Якщо SMTP налаштовано — лист клієнту теж піде автоматично.
        </div>
      </div>

      <div className="ts-card" style={{ padding: 14, marginTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h2 className="ts-h2" style={{ margin: 0 }}>
            Повернення (Return)
          </h2>
          <button className="ts-btn ts-btnPrimary" disabled={saving} onClick={saveReturn}>
            Зберегти повернення
          </button>
        </div>

        <div className="ts-formGrid" style={{ marginTop: 10 }}>
          <div className="ts-field">
            <div className="ts-label">Статус повернення</div>
            <select className="ts-input" value={retStatus} onChange={(e) => setRetStatus(e.target.value)}>
              <option value="REQUESTED">{returnLabelUa("REQUESTED")}</option>
              <option value="APPROVED">{returnLabelUa("APPROVED")}</option>
              <option value="RETURN_LABEL_SENT">{returnLabelUa("RETURN_LABEL_SENT")}</option>
              <option value="IN_TRANSIT">{returnLabelUa("IN_TRANSIT")}</option>
              <option value="RECEIVED">{returnLabelUa("RECEIVED")}</option>
              <option value="REFUNDED">{returnLabelUa("REFUNDED")}</option>
              <option value="CANCELLED">{returnLabelUa("CANCELLED")}</option>
            </select>
          </div>

          <div className="ts-field">
            <div className="ts-label">Вартість повернення (€)</div>
            <input className="ts-input" value={retFeeEur} onChange={(e) => setRetFeeEur(e.target.value)} />
          </div>

          <div className="ts-field">
            <div className="ts-label">Оплачено</div>
            <select className="ts-input" value={retFeePaid ? "YES" : "NO"} onChange={(e) => setRetFeePaid(e.target.value === "YES")}>
              <option value="NO">Ні</option>
              <option value="YES">Так</option>
            </select>
          </div>
        </div>

        <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
          <div>
            <div className="ts-label">Причина (від клієнта)</div>
            <textarea className="ts-input" rows={2} value={retReason} onChange={(e) => setRetReason(e.target.value)} placeholder="(необов’язково)" />
          </div>
          <div>
            <div className="ts-label">Інструкція / нотатка клієнту</div>
            <textarea className="ts-input" rows={3} value={retAdminNote} onChange={(e) => setRetAdminNote(e.target.value)} placeholder="Куди відправити, як оплатити 20€, строки, контакти…" />
          </div>
        </div>

        <div className="ts-muted" style={{ marginTop: 8, fontSize: 12 }}>
          При збереженні створюється подія RETURN. Якщо SMTP налаштовано — клієнт отримає лист.
        </div>
      </div>

      <div className="ts-divider" />

      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "1.1fr .9fr" }}>
        <div className="ts-card" style={{ padding: 14 }}>
          <h2 className="ts-h2">Клієнт і доставка</h2>
          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            <div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Клієнт</div>
              <div style={{ fontWeight: 750 }}>
                {order.firstName} {order.lastName}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Контакти</div>
              <div>
                {order.email} · {order.phone}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Місто</div>
              <div>{order.npCity || "—"}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Відділення НП</div>
              <div>{order.npBranch || "—"}</div>
            </div>
          </div>

          {order.comment ? (
            <div style={{ marginTop: 10 }}>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Коментар клієнта</div>
              <div className="ts-card" style={{ padding: 10, marginTop: 6, background: "rgba(255,255,255,.5)" }}>
                {order.comment}
              </div>
            </div>
          ) : null}
        </div>

        <div className="ts-card" style={{ padding: 14 }}>
          <h2 className="ts-h2">Статуси</h2>
          <div className="ts-formGrid">
            <div className="ts-field">
              <div className="ts-label">Статус</div>
              <select className="ts-input" value={status} onChange={(e) => setStatus(e.target.value as any)}>
                <option value="PROCESSING">PROCESSING</option>
                <option value="AWAITING_PAYMENT">AWAITING_PAYMENT</option>
                <option value="PAID">PAID</option>
                <option value="PURCHASED">PURCHASED</option>
                <option value="SHIPPED">SHIPPED</option>
                <option value="DELIVERED">DELIVERED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>

            <div className="ts-field">
              <div className="ts-label">Оплата</div>
              <select className="ts-input" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as any)}>
                <option value="UNPAID">UNPAID</option>
                <option value="PAID">PAID</option>
              </select>
            </div>

            <div className="ts-field">
              <div className="ts-label">Куплено</div>
              <input className="ts-input" type="date" value={purchasedAt} onChange={(e) => setPurchasedAt(e.target.value)} />
            </div>

            <div className="ts-field">
              <div className="ts-label">Відправлено</div>
              <input className="ts-input" type="date" value={shippedAt} onChange={(e) => setShippedAt(e.target.value)} />
            </div>

            <div className="ts-field">
              <div className="ts-label">Доставлено</div>
              <input className="ts-input" type="date" value={deliveredAt} onChange={(e) => setDeliveredAt(e.target.value)} />
            </div>

            <div className="ts-field">
              <div className="ts-label">Трек-номер</div>
              <input className="ts-input" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="NP / DHL / …" />
            </div>
          </div>

          <div style={{ marginTop: 10 }}>
            <div className="ts-label">Нотатка адміна</div>
            <textarea className="ts-input" rows={4} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} placeholder="Що зроблено, що залишилось, контакти, нюанси…" />
          </div>
        </div>
      </div>

      <div className="ts-divider" />

      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "1fr 1fr" }}>
        <div className="ts-card" style={{ padding: 14 }}>
          <h2 className="ts-h2">Склад замовлення</h2>

          {(items?.length ?? 0) === 0 ? (
            <div className="ts-empty">Немає товарів (items).</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ textAlign: "left", fontSize: 12, opacity: 0.75 }}>
                    <th style={{ padding: "8px 6px" }}>Посилання</th>
                    <th style={{ padding: "8px 6px" }}>К-сть</th>
                    <th style={{ padding: "8px 6px" }}>Ціна</th>
                    <th style={{ padding: "8px 6px" }}>Вага</th>
                    <th style={{ padding: "8px 6px" }}>Параметри</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.id} style={{ borderTop: "1px solid rgba(47,42,38,.10)" }}>
                      <td style={{ padding: "10px 6px" }}>
                        <a className="ts-link" href={it.url} target="_blank" rel="noreferrer">
                          Відкрити
                        </a>
                      </td>
                      <td style={{ padding: "10px 6px" }}>{it.qty}</td>
                      <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>{money(it.unitPriceSek)} SEK</td>
                      <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>{money(it.unitWeightKg, 2)} kg</td>
                      <td style={{ padding: "10px 6px", fontSize: 12, opacity: 0.85 }}>
                        {it.size ? <div>Розмір: {it.size}</div> : null}
                        {it.color ? <div>Колір: {it.color}</div> : null}
                        {it.note ? <div>Нотатка: {it.note}</div> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {order.links ? (
            <div style={{ marginTop: 10 }}>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Сирі посилання (як прислав клієнт)</div>
              <pre className="ts-card" style={{ padding: 10, marginTop: 6, whiteSpace: "pre-wrap" }}>
                {order.links}
              </pre>
            </div>
          ) : null}
        </div>

        <div className="ts-card" style={{ padding: 14 }}>
          <h2 className="ts-h2">Фінанси</h2>

          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            <div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Товари</div>
              <div>
                <b>{money(order.goodsSek)}</b> SEK
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Вага</div>
              <div>{money(order.weightKg, 2)} kg</div>
            </div>
            <div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Сервіс</div>
              <div>{money(order.serviceFeeSek)} SEK</div>
            </div>
            <div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Доставка</div>
              <div>{money(order.shippingSek)} SEK</div>
            </div>
            <div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Мито</div>
              <div>{money(order.dutySek)} SEK</div>
            </div>
            <div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>Разом</div>
              <div>
                <b>{money(order.totalSek)}</b> SEK · {money(order.totalUsd)} USD
              </div>
            </div>
          </div>

          <div className="ts-divider" />

          <h3 className="ts-h3">Фактичні витрати (для прибутку)</h3>

          <div className="ts-formGrid">
            <div className="ts-field">
              <div className="ts-label">Закупка товарів, SEK</div>
              <input className="ts-input" inputMode="decimal" value={purchaseGoodsSek} onChange={(e) => setPurchaseGoodsSek(e.target.value)} placeholder="наприклад 3200" />
            </div>
            <div className="ts-field">
              <div className="ts-label">Доставка (факт), SEK</div>
              <input className="ts-input" inputMode="decimal" value={purchaseShippingSek} onChange={(e) => setPurchaseShippingSek(e.target.value)} placeholder="наприклад 450" />
            </div>
            <div className="ts-field">
              <div className="ts-label">Мито (факт), SEK</div>
              <input className="ts-input" inputMode="decimal" value={purchaseDutySek} onChange={(e) => setPurchaseDutySek(e.target.value)} placeholder="наприклад 120" />
            </div>
            <div className="ts-field">
              <div className="ts-label">Додаткові витрати, SEK</div>
              <input className="ts-input" inputMode="decimal" value={extraFeesSek} onChange={(e) => setExtraFeesSek(e.target.value)} placeholder="упаковка, комісія, …" />
            </div>
          </div>

          <div style={{ marginTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ fontSize: 12, opacity: 0.75 }}>Прибуток (preview):</div>
            <div style={{ fontSize: 18, fontWeight: 850 }}>{profitPreview == null ? "—" : `${money(profitPreview, 2)} SEK`}</div>
          </div>

          {order.profitSek != null ? (
            <div style={{ fontSize: 12, opacity: 0.75, marginTop: 6 }}>
              В БД збережено: <b>{money(order.profitSek, 2)} SEK</b>
            </div>
          ) : (
            <div style={{ fontSize: 12, opacity: 0.75, marginTop: 6 }}>Щоб зберегти прибуток — введи хоча б одне поле витрат і натисни «Зберегти».</div>
          )}
        </div>
      </div>

      <div className="ts-card" style={{ padding: 14, marginTop: 12 }}>
        <h2 className="ts-h2">Email клієнту</h2>
        <div style={{ fontSize: 12, opacity: 0.75, marginTop: 6 }}>
          Відправка через SMTP (налаштовується у .env.local). Лист піде на: <b>{order.email}</b>
        </div>

        <div className="ts-field" style={{ marginTop: 12 }}>
          <div className="ts-label">Тема</div>
          <input className="ts-input" value={mailSubject} onChange={(e) => setMailSubject(e.target.value)} placeholder={`True Sweden · Order #${order.orderNo ?? ""}`} />
        </div>

        <div className="ts-field" style={{ marginTop: 12 }}>
          <div className="ts-label">Текст</div>
          <textarea
            className="ts-input"
            rows={6}
            style={{ height: "auto", paddingTop: 12, paddingBottom: 12 }}
            value={mailBody}
            onChange={(e) => setMailBody(e.target.value)}
            placeholder="Напишіть повідомлення клієнту…"
          />
        </div>

        <div className="ts-btnRow" style={{ marginTop: 12 }}>
          <button className="ts-btn ts-btnGold" onClick={sendEmailToCustomer} disabled={mailSending}>
            {mailSending ? "Відправка…" : "Відправити email"}
          </button>

          <button
            className="ts-btn ts-btnGhost"
            onClick={() => {
              setMailSubject(`True Sweden · Order #${order.orderNo ?? ""}`);
              setMailBody(
                `Доброго дня!\n\nДякуємо за замовлення #${order.orderNo ?? ""}.\n\n` +
                  `Якщо у вас є питання — просто відповідайте на цей лист.\n\nЗ повагою,\nTrue Sweden`
              );
            }}
            disabled={mailSending}
          >
            Шаблон
          </button>
        </div>
      </div>

      <div className="ts-divider" />
      <div style={{ fontSize: 12, opacity: 0.75 }}>
        Створено: {new Date(order.createdAt).toLocaleString("sv-SE")} · Оновлено: {new Date(order.updatedAt).toLocaleString("sv-SE")}
      </div>
    </div>
  );
}