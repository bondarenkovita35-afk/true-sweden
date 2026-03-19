"use client";

import { useEffect, useMemo, useState } from "react";

type AnyOrder = Record<string, any>;

type Row = {
  month: string;
  orders: number;
  revenueSek: number;
  profitSek: number;
};

type TopRow = {
  key: string;
  orders: number;
  revenueSek: number;
  profitSek: number;
};

function money(value: unknown, digits = 0) {
  const n = Number(value ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  return safe.toLocaleString("sv-SE", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function n0(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function firstNonEmptyString(...values: unknown[]) {
  for (const v of values) {
    const s = String(v ?? "").trim();
    if (s) return s;
  }
  return "";
}

function hostFromUrl(value: unknown) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  try {
    const url = new URL(raw);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function getCreatedDate(order: AnyOrder) {
  const raw =
    order?.createdAt ??
    order?.created ??
    order?.date ??
    order?.created_at ??
    order?.updatedAt ??
    null;

  if (!raw) return null;

  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getMonthKey(order: AnyOrder) {
  const d = getCreatedDate(order);
  if (!d) return "unknown";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function getRevenueSek(order: AnyOrder) {
  return n0(
    order?.totalSek ??
      order?.total ??
      order?.amountSek ??
      order?.sumSek ??
      order?.amount ??
      order?.finalAmount ??
      order?.totalAmount ??
      order?.clientTotalSek ??
      order?.price ??
      0
  );
}

function getCostsSek(order: AnyOrder) {
  const purchase = n0(
    order?.actualPurchaseSek ??
      order?.purchaseSek ??
      order?.costPurchaseSek ??
      order?.costSek ??
      order?.buySek
  );

  const shipping = n0(
    order?.actualShippingSek ??
      order?.shippingSek ??
      order?.deliverySek ??
      order?.costShippingSek
  );

  const customs = n0(
    order?.actualCustomsSek ??
      order?.customsSek ??
      order?.dutySek ??
      order?.taxSek ??
      order?.vatSek
  );

  const extra = n0(
    order?.actualExtraSek ??
      order?.extraSek ??
      order?.additionalSek ??
      order?.otherCostsSek
  );

  const actualTotalCosts = n0(
    order?.actualCostsSek ??
      order?.actualTotalCostsSek ??
      order?.costsSek ??
      order?.expensesSek
  );

  if (actualTotalCosts > 0) return actualTotalCosts;
  return purchase + shipping + customs + extra;
}

function getProfitSek(order: AnyOrder) {
  const dbProfit = Number(order?.profitSek);
  if (Number.isFinite(dbProfit)) return dbProfit;

  return getRevenueSek(order) - getCostsSek(order);
}

function getCity(order: AnyOrder) {
  return (
    firstNonEmptyString(
      order?.npCity,
      order?.city,
      order?.deliveryCity,
      order?.shippingCity,
      order?.customerCity,
      order?.addressCity
    ) || "—"
  );
}

function getShopHost(order: AnyOrder) {
  const url =
    firstNonEmptyString(
      order?.items?.[0]?.url,
      order?.items?.[0]?.link,
      order?.productUrl,
      order?.productLink,
      order?.links,
      order?.url,
      order?.shopUrl
    ) || "";

  return hostFromUrl(url) || "(unknown)";
}

/**
 * Более мягкая логика:
 * 1) если явно cancelled/refunded/failed/draft/unpaid -> исключаем
 * 2) если явно paid/completed/delivered/confirmed etc -> включаем
 * 3) если есть булевые признаки оплаты -> включаем
 * 4) если заказ имеет выручку > 0 и не выглядит отменённым -> тоже включаем
 */
function isPaidLike(order: AnyOrder) {
  const status = firstNonEmptyString(
    order?.status,
    order?.paymentStatus,
    order?.state,
    order?.orderStatus
  ).toLowerCase();

  const paidBool =
    order?.isPaid === true ||
    order?.paid === true ||
    order?.paidAt != null ||
    order?.paymentConfirmed === true ||
    order?.paymentReceived === true ||
    order?.isPaymentConfirmed === true;

  const bad =
    status.includes("cancel") ||
    status.includes("canceled") ||
    status.includes("cancelled") ||
    status.includes("refund") ||
    status.includes("failed") ||
    status.includes("unpaid") ||
    status.includes("draft") ||
    status.includes("отмен") ||
    status.includes("скас") ||
    status.includes("чернет") ||
    status.includes("очіку");

  if (bad) return false;

  const good =
    status.includes("paid") ||
    status.includes("success") ||
    status.includes("completed") ||
    status.includes("delivered") ||
    status.includes("done") ||
    status.includes("confirmed") ||
    status.includes("approved") ||
    status.includes("processing") ||
    status.includes("in progress") ||
    status.includes("in_progress") ||
    status.includes("payment_submitted") ||
    status.includes("manual_review") ||
    status.includes("готов") ||
    status.includes("опла") ||
    status.includes("усп") ||
    status.includes("подтверж") ||
    status.includes("викон") ||
    status.includes("достав") ||
    status.includes("в робот") ||
    status.includes("оброб");

  if (good) return true;
  if (paidBool) return true;

  const revenue = getRevenueSek(order);
  return revenue > 0;
}

function extractOrders(payload: any): AnyOrder[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.orders)) return payload.orders;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.rows)) return payload.rows;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.result)) return payload.result;
  return [];
}

function normalizeOrder(order: AnyOrder) {
  return {
    raw: order,
    month: getMonthKey(order),
    totalSek: getRevenueSek(order),
    profitSek: getProfitSek(order),
    city: getCity(order),
    host: getShopHost(order),
  };
}

export default function AdminAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [orders, setOrders] = useState<AnyOrder[]>([]);
  const [rows, setRows] = useState<Row[]>([]);

  async function load() {
    setLoading(true);
    setErr(null);

    try {
      const res = await fetch("/api/admin/orders?page=1&pageSize=500", {
        cache: "no-store",
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || data?.message || "server_error");
      }

      const allOrders = extractOrders(data);

      // Сначала пробуем только "оплаченные"
      let analyticsOrders = allOrders.filter(isPaidLike);

      // Если ничего не нашли — берём все заказы, чтобы аналитика не была пустой
      // и чтобы можно было хотя бы увидеть данные.
      if (analyticsOrders.length === 0 && allOrders.length > 0) {
        analyticsOrders = allOrders;
      }

      setOrders(analyticsOrders);

      const map = new Map<string, Row>();

      for (const order of analyticsOrders) {
        const n = normalizeOrder(order);
        if (n.month === "unknown") continue;

        const current = map.get(n.month) || {
          month: n.month,
          orders: 0,
          revenueSek: 0,
          profitSek: 0,
        };

        current.orders += 1;
        current.revenueSek += n.totalSek;
        current.profitSek += n.profitSek;

        map.set(n.month, current);
      }

      const monthlyRows = Array.from(map.values()).sort((a, b) =>
        a.month < b.month ? 1 : -1
      );

      setRows(monthlyRows);
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка загрузки аналитики"));
      setOrders([]);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const maxRevenue = useMemo(() => {
    return Math.max(1, ...rows.map((r) => r.revenueSek));
  }, [rows]);

  const topCities = useMemo(() => {
    const map = new Map<string, TopRow>();

    for (const order of orders) {
      const n = normalizeOrder(order);
      const key = n.city || "—";

      const current = map.get(key) || {
        key,
        orders: 0,
        revenueSek: 0,
        profitSek: 0,
      };

      current.orders += 1;
      current.revenueSek += n.totalSek;
      current.profitSek += n.profitSek;

      map.set(key, current);
    }

    return Array.from(map.values())
      .sort((a, b) => b.orders - a.orders || b.revenueSek - a.revenueSek)
      .slice(0, 8);
  }, [orders]);

  const topShops = useMemo(() => {
    const map = new Map<string, TopRow>();

    for (const order of orders) {
      const n = normalizeOrder(order);
      const key = n.host || "(unknown)";

      const current = map.get(key) || {
        key,
        orders: 0,
        revenueSek: 0,
        profitSek: 0,
      };

      current.orders += 1;
      current.revenueSek += n.totalSek;
      current.profitSek += n.profitSek;

      map.set(key, current);
    }

    return Array.from(map.values())
      .sort((a, b) => b.orders - a.orders || b.revenueSek - a.revenueSek)
      .slice(0, 8);
  }, [orders]);

  return (
    <div style={{ padding: 18 }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 className="ts-h1">Аналитика</h1>
          <p className="ts-lead">
            Сводка по месяцам + топ городов/магазинов.
          </p>
        </div>

        <div className="ts-btnRow">
          <button
            className="ts-btn ts-btnGhost"
            onClick={load}
            disabled={loading}
          >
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
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 12,
              marginTop: 14,
            }}
          >
            <div className="ts-card" style={{ padding: 12 }}>
              <div style={{ fontWeight: 850, marginBottom: 8 }}>Топ городов</div>

              {topCities.length === 0 ? (
                <div className="ts-empty">Нет данных.</div>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  {topCities.map((r) => (
                    <div
                      key={r.key}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 10,
                        fontSize: 13,
                      }}
                    >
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
              <div style={{ fontWeight: 850, marginBottom: 8 }}>
                Топ магазинов (по домену ссылки)
              </div>

              {topShops.length === 0 ? (
                <div className="ts-empty">Нет данных.</div>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  {topShops.map((r) => (
                    <div
                      key={r.key}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 10,
                        fontSize: 13,
                      }}
                    >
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
                Магазин определяется по домену первой ссылки товара.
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
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 12,
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ fontWeight: 850 }}>{r.month}</div>
                      <div style={{ fontSize: 12, opacity: 0.75 }}>
                        Заказов: <b>{r.orders}</b>
                      </div>
                    </div>

                    <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 12,
                          opacity: 0.8,
                        }}
                      >
                        <span>Выручка</span>
                        <b>{money(r.revenueSek)} SEK</b>
                      </div>

                      <div
                        style={{
                          height: 10,
                          borderRadius: 999,
                          background: "rgba(47,42,38,.10)",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${Math.round(
                              (r.revenueSek / maxRevenue) * 100
                            )}%`,
                            background: "rgba(47,42,38,.38)",
                          }}
                        />
                      </div>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 12,
                          opacity: 0.8,
                        }}
                      >
                        <span>Прибыль</span>
                        <b>{money(r.profitSek)} SEK</b>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="ts-divider" />
            <div style={{ fontSize: 12, opacity: 0.75 }}>
              Если прибыль 0 — в заказе могут быть не заполнены расходы либо поля
              называются иначе.
            </div>
          </div>
        </>
      )}
    </div>
  );
}