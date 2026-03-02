"use client";

import { useEffect, useMemo, useState } from "react";

type CartItem = {
  id: string;
  url: string;
  unitPriceSek: number;
  unitWeightKg: number;
  qty: number;
  size?: string;
  color?: string;
  note?: string;
};

type TotalsPayload = {
  totalSek: number;
  totalKg: number;
  items: Array<{
    id: string;
    url: string;
    qty: number;
    size?: string;
    color?: string;
    note?: string;
    priceSek: number;
    weightKg: number;
  }>;
};

const STORAGE_KEY = "true_sweden_cart_v1";

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function safeReadCart(): CartItem[] {
  try {
    if (typeof window === "undefined") return [];
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as CartItem[];
  } catch {
    return [];
  }
}

export default function Cart({ onTotalsChange }: { onTotalsChange?: (totals: TotalsPayload) => void }) {
  // ✅ ВАЖНО: читаем localStorage сразу при создании state
  const [items, setItems] = useState<CartItem[]>(() => safeReadCart());

  // inputs
  const [url, setUrl] = useState("");
  const [unitPriceSek, setUnitPriceSek] = useState<string>("1000");
  const [unitWeightKg, setUnitWeightKg] = useState<string>("1.0");
  const [qty, setQty] = useState<string>("1");
  const [size, setSize] = useState<string>("");
  const [color, setColor] = useState<string>("");
  const [note, setNote] = useState<string>("");

  // ✅ SAVE всегда когда items меняются
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const totals = useMemo(() => {
    const totalSek = items.reduce((s, x) => s + x.unitPriceSek * x.qty, 0);
    const totalKg = items.reduce((s, x) => s + x.unitWeightKg * x.qty, 0);
    return { totalSek, totalKg };
  }, [items]);

  // send up (optional)
  useEffect(() => {
    onTotalsChange?.({
      totalSek: totals.totalSek,
      totalKg: totals.totalKg,
      items: items.map((x) => ({
        id: x.id,
        url: x.url,
        qty: x.qty,
        size: x.size,
        color: x.color,
        note: x.note,
        priceSek: x.unitPriceSek * x.qty,
        weightKg: x.unitWeightKg * x.qty,
      })),
    });
  }, [items, totals.totalSek, totals.totalKg, onTotalsChange]);

  function addItem() {
    const cleanUrl = url.trim();
    if (!cleanUrl) return alert("Вкажи посилання на товар (URL).");

    try {
      new URL(cleanUrl);
    } catch {
      return alert("Посилання не схоже на URL. Скопіюй повну адресу (https://...)");
    }

    const p = Number(unitPriceSek);
    const w = Number(unitWeightKg);
    const q = Number(qty);

    if (!Number.isFinite(p) || p <= 0) return alert("Ціна має бути числом більше 0.");
    if (!Number.isFinite(w) || w <= 0) return alert("Вага має бути числом більше 0.");
    if (!Number.isFinite(q) || q <= 0) return alert("Кількість має бути числом більше 0.");

    const newItem: CartItem = {
      id: uid(),
      url: cleanUrl,
      unitPriceSek: p,
      unitWeightKg: w,
      qty: q,
      size: size.trim() || undefined,
      color: color.trim() || undefined,
      note: note.trim() || undefined,
    };

    setItems((prev) => [newItem, ...prev]);

    setUrl("");
    setQty("1");
    setSize("");
    setColor("");
    setNote("");
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  function clearCart() {
    if (!confirm("Очистити кошик?")) return;
    setItems([]);
  }

  return (
    <div className="ts-card ts-section" style={{ marginBottom: 18 }}>
      <h2 className="ts-h2" style={{ marginBottom: 10 }}>
        Додати товар
      </h2>

      <p className="ts-muted" style={{ marginTop: 0, marginBottom: 16 }}>
        Дані збережуться, навіть якщо ти підеш на іншу сторінку сайту і повернешся.
      </p>

      <div className="ts-formGrid">
        <label className="ts-field">
          <span className="ts-label">Посилання на товар (URL)</span>
          <input className="ts-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.zara.com/..." />
        </label>

        <label className="ts-field">
          <span className="ts-label">Ціна (SEK) за 1 шт</span>
          <input className="ts-input" inputMode="decimal" value={unitPriceSek} onChange={(e) => setUnitPriceSek(e.target.value)} placeholder="1000" />
        </label>

        <label className="ts-field">
          <span className="ts-label">Вага (кг) за 1 шт</span>
          <input className="ts-input" inputMode="decimal" value={unitWeightKg} onChange={(e) => setUnitWeightKg(e.target.value)} placeholder="1.0" />
        </label>
      </div>

      <div className="ts-formGrid" style={{ marginTop: 12, gridTemplateColumns: "1fr 1fr 1fr" }}>
        <label className="ts-field">
          <span className="ts-label">Кількість (qty)</span>
          <input className="ts-input" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} />
        </label>

        <label className="ts-field">
          <span className="ts-label">Розмір (size)</span>
          <input className="ts-input" value={size} onChange={(e) => setSize(e.target.value)} placeholder="S / M / L / 38..." />
        </label>

        <label className="ts-field">
          <span className="ts-label">Колір (color)</span>
          <input className="ts-input" value={color} onChange={(e) => setColor(e.target.value)} placeholder="black / beige / blue..." />
        </label>
      </div>

      <label className="ts-field" style={{ marginTop: 12, display: "block" }}>
        <span className="ts-label">Коментар (необовʼязково)</span>
        <input className="ts-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Напр. хочу як на фото №2..." />
      </label>

      <div className="ts-btnRow">
        <button className="ts-btn ts-btnPrimary" onClick={addItem}>
          Додати у кошик
        </button>
        <button className="ts-btn ts-btnGhost" onClick={clearCart} disabled={items.length === 0}>
          Очистити кошик
        </button>
      </div>

      <div className="ts-divider" />

      <div className="ts-cartHeader">
        <h2 className="ts-h2" style={{ margin: 0 }}>
          Кошик ({items.length})
        </h2>
        <div className="ts-muted" style={{ fontSize: 13 }}>
          Сума товарів: <b>{totals.totalSek.toLocaleString("uk-UA")} kr</b> • Вага: <b>{totals.totalKg.toFixed(1)} кг</b>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="ts-empty">Поки що кошик порожній. Додай перший товар вище.</div>
      ) : (
        <div className="ts-cartList">
          {items.map((x) => {
            const linePrice = x.unitPriceSek * x.qty;
            const lineWeight = x.unitWeightKg * x.qty;

            return (
              <div className="ts-cartItem" key={x.id}>
                <div className="ts-cartMain">
                  <a className="ts-cartLink" href={x.url} target="_blank" rel="noreferrer">
                    {x.url}
                  </a>

                  <div className="ts-cartMeta">
                    <span>К-сть: {x.qty}</span>
                    {x.size ? <span>Розмір: {x.size}</span> : null}
                    {x.color ? <span>Колір: {x.color}</span> : null}
                    <span>Ціна: {linePrice.toLocaleString("uk-UA")} kr</span>
                    <span>Вага: {lineWeight.toFixed(1)} кг</span>
                    {x.note ? <span>Коментар: {x.note}</span> : null}
                  </div>
                </div>

                <button className="ts-iconBtn" onClick={() => removeItem(x.id)} title="Видалити">
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
