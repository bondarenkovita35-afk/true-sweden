"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { trackClick } from "../../lib/clientTrack";

/** ================= TYPES ================= */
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

type OrderFormState = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;

  npCity: string;
  npBranch: string; // ОБЯЗАТЕЛЬНО

  comment: string;
};

type PersistedState = {
  items: CartItem[];
  form: OrderFormState;
  dutyRate: number;
  sekToUsdRate: number;
};

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function isEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

const STORAGE_KEY = "true_sweden_order_session_v3"; // <-- новая версия ключа

/** ================= CALC =================
0–1500 => 200
1500–2500 => 300
2500–3500 => 400
3500–4500 => 500
4500–5500 => 600
>5000: за каждую следующую 1000 => +50
*/
function calcService(goodsSek: number) {
  if (goodsSek <= 0) return 0;
  if (goodsSek <= 1500) return 200;

  if (goodsSek <= 5000) {
    const extra = goodsSek - 1500;
    const steps = Math.ceil(extra / 1000); // 1..4
    return 200 + steps * 100; // 300..600
  }

  const base = 600; // сервис на 5000
  const stepsAfter = Math.ceil((goodsSek - 5000) / 1000);
  return base + stepsAfter * 50;
}

function calcShipping(weightKg: number) {
  if (weightKg <= 0) return 0;
  if (weightKg <= 10) return 200;
  return 200 + Math.ceil(weightKg - 10) * 20;
}

function calcDuty(goodsSek: number, dutyRate: number) {
  if (goodsSek <= 1500) return 0;
  return Math.round(goodsSek * dutyRate);
}

function formatSek(n: number) {
  return `${n.toLocaleString("uk-UA")} kr`;
}

/** ================= STORAGE (localStorage) =================
ВАЖНО: используем localStorage (не стирается при переходах/перезагрузке).
И главное: не сохраняем, пока не сделали hydrate.
*/
function loadState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (!Array.isArray(parsed.items)) return null;
    return parsed as PersistedState;
  } catch {
    return null;
  }
}

function saveState(state: PersistedState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

/** ================= PAGE ================= */
export default function OrderPage() {
  /** ===== DEFAULTS ===== */
  const defaultForm: OrderFormState = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    npCity: "",
    npBranch: "",
    comment: "",
  };

  /** ===== STATE ===== */
  const [items, setItems] = useState<CartItem[]>([]);
  const [form, setForm] = useState<OrderFormState>(defaultForm);

  const [dutyRate, setDutyRate] = useState<number>(0.1);
  const [sekToUsdRate, setSekToUsdRate] = useState<number>(0.095);

  // add item fields
  const [url, setUrl] = useState("");
  const [unitPriceSek, setUnitPriceSek] = useState<string>("1000");
  const [unitWeightKg, setUnitWeightKg] = useState<string>("1");
  const [qty, setQty] = useState<string>("1");
  const [size, setSize] = useState<string>("");
  const [color, setColor] = useState<string>("");
  const [note, setNote] = useState<string>("");

  // submit
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ publicNumber: string; orderDbId: string } | null>(null);

  // ✅ Ключевое: флаг гидрации
  const [hydrated, setHydrated] = useState(false);

  /** ===== LOAD once (hydrate) ===== */
  useEffect(() => {
    const st = loadState();

    if (st) {
      setItems(st.items || []);
      setForm(st.form || defaultForm);
      if (typeof st.dutyRate === "number") setDutyRate(st.dutyRate);
      if (typeof st.sekToUsdRate === "number") setSekToUsdRate(st.sekToUsdRate);
    }

    // ✅ только после загрузки разрешаем сохранение
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** ===== SAVE on any change (НО ТОЛЬКО ПОСЛЕ hydrate) ===== */
  useEffect(() => {
    if (!hydrated) return; // ✅ вот это и фиксит “пропадает”
    saveState({ items, form, dutyRate, sekToUsdRate });
  }, [items, form, dutyRate, sekToUsdRate, hydrated]);

  /** ===== TOTALS ===== */
  const goodsSek = useMemo(() => items.reduce((s, x) => s + x.unitPriceSek * x.qty, 0), [items]);
  const weightKg = useMemo(() => items.reduce((s, x) => s + x.unitWeightKg * x.qty, 0), [items]);

  const serviceFeeSek = useMemo(() => calcService(goodsSek), [goodsSek]);
  const shippingSek = useMemo(() => calcShipping(weightKg), [weightKg]);
  const dutySek = useMemo(() => calcDuty(goodsSek, dutyRate), [goodsSek, dutyRate]);

  const totalSek = useMemo(
    () => goodsSek + serviceFeeSek + shippingSek + dutySek,
    [goodsSek, serviceFeeSek, shippingSek, dutySek]
  );

  const totalUsd = useMemo(() => {
    const v = totalSek * sekToUsdRate;
    return Number.isFinite(v) ? Math.round(v) : 0;
  }, [totalSek, sekToUsdRate]);

  const linksFromCart = useMemo(() => items.map((x) => x.url).filter(Boolean).join("\n"), [items]);

  /** ===== CART ACTIONS ===== */
  function addItem() {
    setError(null);
    setSuccess(null);

    const cleanUrl = url.trim();
    if (!cleanUrl) return setError("Додайте посилання на товар (URL).");

    try {
      new URL(cleanUrl);
    } catch {
      return setError("Посилання не схоже на URL. Скопіюйте повну адресу (https://...)");
    }

    const p = Number(unitPriceSek);
    const w = Number(unitWeightKg);
    const q = Number(qty);

    if (!Number.isFinite(p) || p <= 0) return setError("Ціна має бути числом більше 0.");
    if (!Number.isFinite(w) || w <= 0) return setError("Вага має бути числом більше 0.");
    if (!Number.isFinite(q) || q <= 0) return setError("Кількість має бути числом більше 0.");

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

  /** ===== FORM ===== */
  function updateForm<K extends keyof OrderFormState>(key: K, value: OrderFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  /** ===== SUBMIT ===== */
  async function submitOrder() {
    trackClick("order_submit");
    setError(null);
    setSuccess(null);

    if (!form.firstName.trim()) return setError("Вкажіть ім’я");
    if (!form.lastName.trim()) return setError("Вкажіть прізвище");
    if (!form.email.trim()) return setError("Вкажіть email");
    if (!isEmail(form.email.trim())) return setError("Email введено некоректно");
    if (!form.phone.trim()) return setError("Вкажіть телефон");
    if (!form.npCity.trim()) return setError("Вкажіть місто Нової Пошти");
    if (!form.npBranch.trim()) return setError("Вкажіть № відділення / поштомату Нової Пошти");
    if (!linksFromCart.trim()) return setError("Додайте хоча б 1 товар у кошик (посилання).");

    setSending(true);

    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        npCity: form.npCity.trim(),
        npBranch: form.npBranch.trim(),

        comment: form.comment.trim(),
        links: linksFromCart,

        cart: items.map(({ id, ...rest }) => rest),
        totals: {
          goodsSek,
          weightKg,
          serviceFeeSek,
          shippingSek,
          dutySek,
          dutyRate,
          sekToUsd: sekToUsdRate,
          totalSek,
          totalUsd,
        },
      };

      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        const code = data?.error ? String(data.error) : "unknown_error";
        const map: Record<string, string> = {
          name_required: "Вкажіть ім’я та прізвище",
          email_invalid: "Email введено некоректно",
          bad_request: "Помилка запиту. Перевірте дані.",
          unknown_error: "Не вдалося відправити заявку",
        };
        throw new Error(map[code] || "Не вдалося відправити заявку");
      }

      setSuccess({
        publicNumber: String(data?.order?.publicNumber || "OK"),
        orderDbId: String(data?.order?.id || ""),
      });

      // очищаем только после успеха
      setItems([]);
      setForm(defaultForm);

      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    } catch (e: any) {
      setError(e?.message || "Не вдалося відправити заявку");
    } finally {
      setSending(false);
    }
  }

  /** ===== UI ===== */
  return (
    <div className="ts-page">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h1">Оформлення замовлення</h1>
          <p className="ts-lead">
            Додайте товари у кошик, перевірте розрахунок, заповніть дані доставки (Нова Пошта) та підтвердіть замовлення.
          </p>

          <div className="ts-btnRow" style={{ marginTop: 12 }}>
            <Link className="ts-btn ts-btnPrimary" href="/stores" target="_blank">
              🔗 Магазини (у новій вкладці)
            </Link>
            <Link className="ts-btn ts-btnGhost" href="/ai-fitting">
              ✨ AI-примірочна
            </Link>
          </div>

          <div className="ts-muted" style={{ marginTop: 10 }}>
            Стан збереження:{" "}
            <b>{hydrated ? "✅ дані завантажено і зберігаються" : "⏳ завантаження..."}</b>
          </div>
        </div>

        <div className="ts-divider" />

        {/* 1) ADD ITEM */}
        <div className="ts-card ts-section">
          <h2 className="ts-h2">1) Додати товар</h2>

          <div className="ts-formGrid" style={{ marginTop: 12 }}>
            <label className="ts-field">
              <span className="ts-label">Посилання на товар (URL)</span>
              <input className="ts-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.zara.com/..." />
            </label>

            <label className="ts-field">
              <span className="ts-label">Ціна (SEK) за 1 шт</span>
              <input className="ts-input" inputMode="decimal" value={unitPriceSek} onChange={(e) => setUnitPriceSek(e.target.value)} />
            </label>

            <label className="ts-field">
              <span className="ts-label">Вага (кг) за 1 шт</span>
              <input className="ts-input" inputMode="decimal" value={unitWeightKg} onChange={(e) => setUnitWeightKg(e.target.value)} />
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
            <button className="ts-btn ts-btnPrimary" type="button" onClick={addItem}>
              Додати у кошик
            </button>
            <button className="ts-btn ts-btnGhost" type="button" onClick={clearCart} disabled={items.length === 0}>
              Очистити кошик
            </button>
          </div>
        </div>

        <div className="ts-divider" />

        {/* 2) CART */}
        <div className="ts-card ts-section">
          <div className="ts-cartHeader">
            <h2 className="ts-h2" style={{ margin: 0 }}>
              2) Кошик ({items.length})
            </h2>
            <div className="ts-muted" style={{ fontSize: 13 }}>
              Сума товарів: <b>{formatSek(goodsSek)}</b> • Вага: <b>{weightKg.toFixed(1)} кг</b>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="ts-empty">Поки що кошик порожній. Додайте перший товар вище.</div>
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
                        <span>Ціна: {formatSek(linePrice)}</span>
                        <span>Вага: {lineWeight.toFixed(1)} кг</span>
                        {x.note ? <span>Коментар: {x.note}</span> : null}
                      </div>
                    </div>

                    <button className="ts-iconBtn" type="button" onClick={() => removeItem(x.id)} title="Видалити">
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="ts-divider" />

        {/* 3) CALC */}
        <div className="ts-card ts-section">
          <h2 className="ts-h2">3) Розрахунок (SEK + USD)</h2>

          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", marginTop: 12 }}>
            <label>
              <div style={{ fontSize: 12, color: "rgba(47,42,38,.72)" }}>Мито (частка)</div>
              <input className="ts-input" value={dutyRate} onChange={(e) => setDutyRate(Number(e.target.value || 0))} type="number" step="0.01" min={0} />
            </label>

            <label>
              <div style={{ fontSize: 12, color: "rgba(47,42,38,.72)" }}>Курс SEK → USD</div>
              <input className="ts-input" value={sekToUsdRate} onChange={(e) => setSekToUsdRate(Number(e.target.value || 0))} type="number" step="0.001" min={0} />
            </label>
          </div>

          <div className="ts-divider" />

          <div style={{ display: "grid", gap: 10 }}>
            <div>Товари: <strong>{formatSek(goodsSek)}</strong></div>
            <div>Сервіс: <strong>{formatSek(serviceFeeSek)}</strong></div>
            <div>Доставка: <strong>{formatSek(shippingSek)}</strong></div>
            <div>Мито: <strong>{formatSek(dutySek)}</strong></div>

            <div style={{ marginTop: 6, fontSize: 18 }}>
              Разом: <strong>{formatSek(totalSek)}</strong>{" "}
              <span style={{ color: "rgba(47,42,38,.62)" }}>(≈ {totalUsd} USD)</span>
            </div>
          </div>

          <div style={{ marginTop: 12, fontSize: 12, color: "rgba(47,42,38,.62)", lineHeight: 1.6 }}>
            До 1500 kr мито не застосовується. Доставка: 200 kr до 10 кг, після 10 кг — +20 kr за кожен кг.
            <br />
            За потреби ми можемо <b>розділити замовлення на кілька відправлень</b> — інколи це допомагає оптимізувати витрати залежно від суми та правил оформлення.
          </div>
        </div>

        <div className="ts-divider" />

        {/* 4) CLIENT */}
        <div className="ts-card ts-section">
          <h2 className="ts-h2">4) Дані клієнта (Нова Пошта)</h2>

          <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
            <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              <input className="ts-input" placeholder="Ім’я *" value={form.firstName} onChange={(e) => updateForm("firstName", e.target.value)} />
              <input className="ts-input" placeholder="Прізвище *" value={form.lastName} onChange={(e) => updateForm("lastName", e.target.value)} />
              <input className="ts-input" placeholder="Email *" value={form.email} onChange={(e) => updateForm("email", e.target.value)} />
              <input className="ts-input" placeholder="Телефон *" value={form.phone} onChange={(e) => updateForm("phone", e.target.value)} />

              <input className="ts-input" placeholder="Місто (Нова Пошта) *" value={form.npCity} onChange={(e) => updateForm("npCity", e.target.value)} />
              <input className="ts-input" placeholder="Нова Пошта: № відділення/поштомату *" value={form.npBranch} onChange={(e) => updateForm("npBranch", e.target.value)} />
            </div>

            <textarea
              className="ts-input"
              style={{ height: "auto", paddingTop: 12, paddingBottom: 12 }}
              placeholder="Коментар (необов’язково)"
              value={form.comment}
              onChange={(e) => updateForm("comment", e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <div className="ts-divider" />

        {/* 5) CONFIRM */}
        <div className="ts-card ts-section">
          <h2 className="ts-h2">5) Підтвердження</h2>
          <p className="ts-muted" style={{ marginTop: 10 }}>
            Натискаючи кнопку, ви надсилаєте заявку. Ми зв’яжемося з вами для фінального підтвердження деталей.
          </p>

          {error && (
            <div className="ts-alert ts-alert-error" style={{ marginTop: 12 }}>
              {error}
            </div>
          )}

          {success && (
            <div className="ts-alert ts-alert-success" style={{ marginTop: 12 }}>
              ✅ Заявку відправлено. Номер: <b>{success.publicNumber}</b>
              <div className="ts-muted" style={{ marginTop: 6 }}>
                Перевірка: у терміналі буде лог <b>NEW ORDER</b>.
              </div>
            </div>
          )}

          <div className="ts-btnRow">
            <button className="ts-btn ts-btnPrimary" type="button" onClick={submitOrder} disabled={sending}>
              {sending ? "Відправка..." : "Підтвердити замовлення"}
            </button>


            <a
              className={"ts-btn ts-btnGold" + (success?.orderDbId ? "" : " ts-btnDisabled")}
              href={success?.orderDbId ? `/payment?orderId=${encodeURIComponent(success.orderDbId)}` : "#"}
              onClick={(e) => {
                if (!success?.orderDbId) {
                  e.preventDefault();
                  alert("Спочатку підтвердіть замовлення");
                }
              }}
            >
              Оплатити
            </a>

            <button className="ts-btn ts-btnGhost" type="button" onClick={() => alert("Форму питання зробимо наступним кроком.")}>
              Поставити питання
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
