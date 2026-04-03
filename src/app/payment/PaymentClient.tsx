"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type OrderDto = {
  id: string;
  publicNumber: string;
  status: string;
  paymentStatus: string;
  totalSek: number;
  createdAt: string;
};

function moneySek(n: any) {
  const x = Number(n || 0);
  return x.toLocaleString("sv-SE", { maximumFractionDigits: 0 });
}

function copy(text: string) {
  navigator.clipboard
    .writeText(text)
    .then(() => alert("Скопійовано ✅"))
    .catch(() => prompt("Скопіюй вручну:", text));
}

export default function PaymentClient() {
  const sp = useSearchParams();
  const orderId = sp.get("orderId") || "";
  const product = sp.get("product") || ""; // ai-fitting
  const pack = sp.get("pack") || ""; // S10 | S30

  // NOTE: in Next.js client components, referencing `process` as an object can crash in the browser.
  // Use direct NEXT_PUBLIC_* access (it is inlined at build time).
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "info@truesweden.co";

  const recipientName = process.env.NEXT_PUBLIC_MANUAL_PAY_RECIPIENT_NAME || "";
  const bankName = process.env.NEXT_PUBLIC_MANUAL_PAY_BANK_NAME || "PrivatBank";
  const cardNumber = process.env.NEXT_PUBLIC_MANUAL_PAY_CARD_NUMBER || "";
  const iban = process.env.NEXT_PUBLIC_MANUAL_PAY_IBAN || "";
  const noteTemplate = process.env.NEXT_PUBLIC_MANUAL_PAY_NOTE_TEMPLATE || "TRUE SWEDEN order {{orderNo}}";

  const [order, setOrder] = useState<OrderDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const [txRef, setTxRef] = useState("");
  const [comment, setComment] = useState("");

  const aiPack = useMemo(() => {
    if (product !== "ai-fitting") return null;
    if (pack === "S10") return { title: "AI Fitting — 10 примірок", amountUsd: 5, credits: 10 };
    if (pack === "S30") return { title: "AI Fitting — 30 примірок", amountUsd: 10, credits: 30 };
    return { title: "AI Fitting", amountUsd: 0, credits: 0 };
  }, [product, pack]);

  const purposeText = useMemo(() => {
    const orderNo = order?.publicNumber || "";
    let note = noteTemplate || "TRUE SWEDEN order {{orderNo}}";
    note = note.replaceAll("{{orderNo}}", orderNo || "—");

    if (aiPack) {
      // Keep it short for banking apps
      return `TRUE SWEDEN AI ${pack || "PACK"}`;
    }
    return note;
  }, [noteTemplate, order?.publicNumber, aiPack, pack]);

  useEffect(() => {
    setErr(null);
    setOkMsg(null);
    setOrder(null);

    if (!orderId) return;

    (async () => {
      setLoading(true);
      try {
        const r = await fetch(`/api/orders/${orderId}`, { cache: "no-store" });
        const d = await r.json().catch(() => null);
        if (!r.ok) throw new Error(d?.error || "server_error");
        const o = d?.order;
        setOrder({
          id: o.id,
          publicNumber: o.publicNumber,
          status: o.status,
          paymentStatus: o.paymentStatus,
          totalSek: o?.totals?.totalSek ?? 0,
          createdAt: o.createdAt,
        });
      } catch (e: any) {
        setErr(String(e?.message || "Не вдалося завантажити замовлення"));
      } finally {
        setLoading(false);
      }
    })();
  }, [orderId]);

  async function submitPaymentIntent() {
    setErr(null);
    setOkMsg(null);
    try {
      if (!recipientName || (!cardNumber && !iban)) {
        throw new Error("manual_payment_not_configured");
      }

      if (aiPack) {
        const r = await fetch("/api/tryon/credits/request", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ pack, txRef: txRef.trim(), comment: comment.trim() }),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d?.message || d?.error || "server_error");
        setOkMsg("✅ Дякуємо! Ми перевіримо оплату і нарахуємо примірки. Повідомлення прийде на email.");
        return;
      }

      if (!orderId) throw new Error("orderId_missing");
      const r = await fetch(`/api/orders/${orderId}/payment-submitted`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ txRef: txRef.trim(), comment: comment.trim() }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.message || d?.error || "server_error");
      setOkMsg("✅ Дякуємо! Ми отримали повідомлення про оплату. Статус оновимо після перевірки.");
    } catch (e: any) {
      const msg = String(e?.message || "Помилка");
      if (msg === "manual_payment_not_configured") {
        setErr("Реквізити оплати ще не налаштовано. Напишіть у підтримку: " + contactEmail);
      } else {
        setErr(msg);
      }
    }
  }

  const title = aiPack ? "Оплата AI-примірочної" : "Оплата замовлення";

  return (
    <main className="ts-page">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h1">{title}</h1>
          <p className="ts-lead" style={{ marginBottom: 10 }}>
          Oплата через переказ на карту/IBAN. Після перевірки ми підтвердимо оплату та
            оновимо статус.
          </p>

          {loading ? <div className="ts-empty">Завантаження…</div> : null}
          {err ? (
            <div className="ts-alert ts-alert-error" style={{ marginTop: 10 }}>
              {err}
            </div>
          ) : null}
          {okMsg ? (
            <div className="ts-alert ts-alert-success" style={{ marginTop: 10 }}>
              {okMsg}
            </div>
          ) : null}

          {aiPack ? (
            <div className="ts-card" style={{ marginTop: 12, padding: 14 }}>
              <div style={{ fontWeight: 700 }}>{aiPack.title}</div>
              <div style={{ opacity: 0.75, marginTop: 4 }}>Пакет: {pack} · Примірок: {aiPack.credits}</div>
              <div style={{ marginTop: 8, fontSize: 18 }}>
                Сума до оплати: <b>${aiPack.amountUsd}</b>
              </div>
              <div style={{ marginTop: 8, fontSize: 12, opacity: 0.75 }}>
                Після оплати натисніть «Я оплатив(ла)» — ми нарахуємо кредити вручну.
              </div>
            </div>
          ) : order ? (
            <div className="ts-card" style={{ marginTop: 12, padding: 14 }}>
              <div style={{ fontWeight: 700 }}>Замовлення #{order.publicNumber}</div>
              <div style={{ opacity: 0.75, marginTop: 4 }}>
                Статус: <b>{order.status}</b> · Оплата: <b>{order.paymentStatus}</b>
              </div>
              <div style={{ marginTop: 8, fontSize: 18 }}>
                Сума до оплати: <b>{moneySek(order.totalSek)} kr</b>
              </div>
            </div>
          ) : null}
        </div>

        <div className="ts-divider" />

        <div className="ts-card ts-section">
          <h2 className="ts-h2">Реквізити для оплати</h2>
          <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
            <Row label="Отримувач" value={recipientName || "(не налаштовано)"} onCopy={recipientName ? () => copy(recipientName) : undefined} />
            <Row label="Банк" value={bankName} onCopy={() => copy(bankName)} />
            {cardNumber ? <Row label="Номер карти" value={cardNumber} onCopy={() => copy(cardNumber)} /> : null}
            {iban ? <Row label="IBAN" value={iban} onCopy={() => copy(iban)} /> : null}
            <Row label="Призначення" value={purposeText} onCopy={() => copy(purposeText)} />
          </div>

          <div className="ts-divider" style={{ margin: "16px 0" }} />

          <h3 style={{ margin: 0 }}>Після оплати</h3>
          <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
            <input
              className="ts-input"
              value={txRef}
              onChange={(e) => setTxRef(e.target.value)}
              placeholder="Номер транзакції / коментар "
            />
            <textarea
              className="ts-input"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Додаткова інформація (необов’язково)"
              style={{ height: "auto", paddingTop: 12, paddingBottom: 12 }}
            />
          </div>

          <div className="ts-btnRow" style={{ marginTop: 12 }}>
            <button className="ts-btn ts-btnGold" type="button" onClick={submitPaymentIntent}>
              Я оплатив(ла)
            </button>
            <Link className="ts-btn ts-btnGhost" href={aiPack ? "/ai-fitting" : "/order-status"}>
              ← Назад
            </Link>
            <a className="ts-btn ts-btnGhost" href={`mailto:${contactEmail}`}>
              Написати в підтримку
            </a>
          </div>

          <div style={{ marginTop: 12, fontSize: 12, opacity: 0.75, lineHeight: 1.6 }}>
            Ми підтверджуємо оплату вручну. Зазвичай це займає до кількох годин у робочий час.
          </div>
        </div>
      </div>
    </main>
  );
}

function Row({
  label,
  value,
  onCopy,
}: {
  label: string;
  value: string;
  onCopy?: () => void;
}) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "140px 1fr auto", gap: 10, alignItems: "center" }}>
      <div style={{ fontSize: 12, opacity: 0.7 }}>{label}</div>
      <div style={{ fontWeight: 650, wordBreak: "break-word" }}>{value}</div>
      {onCopy ? (
        <button className="ts-btn ts-btnGhost" type="button" onClick={onCopy} style={{ padding: "8px 10px" }}>
          Copy
        </button>
      ) : (
        <span />
      )}
    </div>
  );
}
