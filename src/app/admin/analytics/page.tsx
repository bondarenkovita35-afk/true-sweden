"use client";

import { useEffect, useMemo, useState } from "react";

type Row = { month: string; orders: number; revenueSek: number; profitSek: number };
type TopRow = { key: string; orders: number; revenueSek: number; profitSek: number };

function money(n: any, digits = 0) {
  const x = Number(n || 0);
  return x.toLocaleString("sv-SE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function hostFromUrl(u: any) {
  try {
    const url = new URL(String(u || ""));
    return url.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function n0(v: any) {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

/** Определяем: заказ считается “оплаченным” или “завершённым” */
function isPaidLike(o: any) {
  const status = String(o?.status || o?.paymentStatus || o?.state || "").toLowerCase().trim();
  const paidBool =
    o?.isPaid === true ||
    o?.paid === true ||
    o?.paidAt != null ||
    o?.paymentConfirmed === true ||
    o?.paymentReceived === true;

  // Если статус есть — фильтруем по нему
  if (status) {
    // сюда попадают любые варианты “оплачено/завершено/в работе”
    const ok =
      status.includes("paid") ||
      status.includes("success") ||
      status.includes("completed") ||
      status.includes("delivered") ||
      status.includes("done") ||
      status.includes("готов") ||
      status.includes("опла") || // оплачено
      status.includes("усп") ||  // успешно
      status.includes("викон") || // виконано
      status.includes("достав"); // доставлено

    const bad =
      status.includes("cancel") ||
      status.includes("canceled") ||
      status.includes("refunded") ||
      status.includes("failed") ||
      status.includes("unpaid") ||
      status.includes("pending") ||
      status.includes("draft") ||
      status.includes("отмен") ||
      status.includes("скас") ||
      status.includes("очіку") ||
      status.includes("чернет");

    // если явно bad — не считаем
    if (bad) return false;
    // если явно ok — считаем
    if (ok) return true;
  }

  // если статуса нет — пробуем по булевым полям
  return paidBool;
}

/**
 * Считаем прибыль:
 * profit = totalSek - (закупка + доставка + мито + доп)
 * Берём “фактические” поля если есть, иначе любые похожие.
 */
function calcProfitSek(o: any) {
  // выручка
  const total = n0(o?.totalSek ?? o?.total ?? o?.amountSek ?? o?.sumSek);

  // фактические расходы (или любые похожие)
  const purchase =
    n0(o?.actualPurchaseSek ?? o?.purchaseSek ?? o?.costPurchaseSek ?? o?.costSek ?? o?.buySek);

  const shipping =
    n0(o?.actualShippingSek ?? o?.shippingSek ?? o?.deliverySek ?? o?.costShippingSek);

  const customs =
    n0(o?.actualCustomsSek ?? o?.customsSek ?? o?.dutySek ?? o?.taxSek ?? o?.vatSek);

  const extra =
    n0(o?.actualExtraSek ?? o?.extraSek ?? o?.additionalSek ?? o?.otherCostsSek);

  // иногда ты могла сохранить “фактические расходы” одной суммой
  const actualTotalCosts =
    n0(o?.actualCostsSek ?? o?.actualTotalCostsSek ?? o?.costsSek ?? o?.expensesSek);

  const costs = actualTotalCosts > 0 ? actualTotalCosts : purchase + shipping + customs + extra;

  const profit = total - costs;

  // если в базе уже есть profitSek — берём его, НО только если он число
  const dbProfit = Number(o?.profitSek);
  if (Number.isFinite(dbProfit)) return dbProfit;

  return profit;
}

/** Нормализуем заказ для аналитики */
function normalizeOrder(o: any) {
  const createdAt = o?.createdAt || o?.created || o?.date || o?.created_at;
  const d = createdAt ? new Date(createdAt) : null;
  const month = d && !isNaN(d.getTime())
    ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    : "unknown";

  const totalSek = n0(o?.totalSek ?? o?.total ?? o?.amountSek ?? o?.sumSek);
  const profitSek = calcProfitSek(o);

  return { raw: o, month, totalSek, profitSek };
}

export default function AdminAnalytics() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  async function load() {
    setErr(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/orders?page=1&pageSize=500", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "server_error");

      const list = (data?.orders || []) as any[];

      // ✅ ВАЖНО: считаем только “оплаченные/готовые”
      const paidList = list.filter(isPaidLike);

      setOrders(paidList);

      // Сводка по месяцам
      const map = new Map<string, { orders: number; revenueSek: number; profitSek: number }>();

      for (const o of paidList) {
        const n = normalizeOrder(o);

        const cur = map.get(n.month) || { orders: 0, revenueSek: 0, profitSek: 0 };
        cur.orders += 1;
        cur.revenueSek += n.totalSek;
        cur.profitSek += n.profitSek;
        map.set(n.month, cur);
      }

      const out: Row[] = Array.from(map.entries())
        .filter(([m]) => m !== "unknown")
        .sort((a, b) => (a[0] < b[0] ? 1 : -1))
        .map(([month, v]) => ({ month, ...v }));

      setRows(out);
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка"));
      setOrders([]);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const maxRevenue = useMemo(() => Math.max(1, ...rows.map((r) => r.revenueSek)), [rows]);

  const topCities = useMemo(() => {
    const map = new Map<string, TopRow>();
    for (const o of orders) {
      const city = String(o?.npCity || o?.city || o?.deliveryCity || "—").trim() || "—";
      const n = normalizeOrder(o);

      const cur = map.get(city) || { key: city, orders: 0, revenueSek: 0, profitSek: 0 };
      cur.orders += 1;
      cur.revenueSek += n.totalSek;
      cur.profitSek += n.profitSek;
      map.set(city, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.orders - a.orders).slice(0, 8);
  }, [orders]);

  const topShops = useMemo(() => {
    const map = new Map<string, TopRow>();
    for (const o of orders) {
      const url = o?.items?.[0]?.url || o?.links || o?.url || "";
      const host = hostFromUrl(url) || "(unknown)";
      const n = normalizeOrder(o);

      const cur = map.get(host) || { key: host, orders: 0, revenueSek: 0, profitSek: 0 };
      cur.orders += 1;
      cur.revenueSek += n.totalSek;
      cur.profitSek += n.profitSek;
      map.set(host, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.orders - a.orders).slice(0, 8);
  }, [orders]);

  return (
    <div style={{ padding: 18 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 className="ts-h1">Аналитика</h1>
          <p className="ts-lead">
            Сводка по месяцам + топ городов/магазинов (на основе <b>оплаченных</b> заказов).
          </p>
        </div>
        <div className="ts-btnRow">
          <button className="ts-btn ts-btnGhost" onClick={load} disabled={loading}>
            Обновить
          </button>
        </div>
      </div>

      {err && (
        <div className="ts-alert ts-alert-error" style={{ marginTop: 12 }}>
          {err}
        </div>
      )}

      {loading ? (
        <p className="ts-lead">Загрузка…</p>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, marginTop: 14 }}>
            <div className="ts-card" style={{ padding: 12 }}>
              <div style={{ fontWeight: 850, marginBottom: 8 }}>Топ городов</div>
              {topCities.length === 0 ? (
                <div className="ts-empty">Нет данных.</div>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  {topCities.map((r) => (
                    <div key={r.key} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13 }}>
                      <span style={{ fontWeight: 700 }}>{r.key}</span>
                      <span className="ts-muted">
                        {r.orders} • {money(r.revenueSek)} SEK
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="ts-card" style={{ padding: 12 }}>
              <div style={{ fontWeight: 850, marginBottom: 8 }}>Топ магазинов (по домену ссылки)</div>
              {topShops.length === 0 ? (
                <div className="ts-empty">Нет данных.</div>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  {topShops.map((r) => (
                    <div key={r.key} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13 }}>
                      <span style={{ fontWeight: 700 }}>{r.key}</span>
                      <span className="ts-muted">
                        {r.orders} • {money(r.revenueSek)} SEK
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="ts-divider" />
              <div className="ts-muted" style={{ fontSize: 12 }}>
                Примечание: магазин определяется по домену первой ссылки товара.
              </div>
            </div>
          </div>

          <div className="ts-card" style={{ padding: 12, marginTop: 14 }}>
            {rows.length === 0 ? (
              <div className="ts-empty">Нет данных.</div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {rows.map((r) => (
                  <div key={r.month} className="ts-card" style={{ padding: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                      <div style={{ fontWeight: 850 }}>{r.month}</div>
                      <div style={{ fontSize: 12, opacity: 0.75 }}>
                        Заказов: <b>{r.orders}</b>
                      </div>
                    </div>

                    <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, opacity: 0.8 }}>
                        <span>Выручка</span>
                        <b>{money(r.revenueSek)} SEK</b>
                      </div>
                      <div style={{ height: 10, borderRadius: 999, background: "rgba(47,42,38,.10)", overflow: "hidden" }}>
                        <div
                          style={{
                            height: "100%",
                            width: `${Math.round((r.revenueSek / maxRevenue) * 100)}%`,
                            background: "rgba(47,42,38,.38)",
                          }}
                        />
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, opacity: 0.8 }}>
                        <span>Прибыль (выручка − фактические расходы)</span>
                        <b>{money(r.profitSek)} SEK</b>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="ts-divider" />
            <div style={{ fontSize: 12, opacity: 0.75 }}>
              Если прибыль 0 — значит в заказе не заполнены расходы (или поля называются иначе).
            </div>
          </div>
        </>
      )}
    </div>
  );
}