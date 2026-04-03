"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Order = {
  id: string;
  status: string;
  paymentStatus: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  npCity?: string | null;
  npBranch: string;
  trackingNumber?: string | null;
  totalSek: number;
  totalUsd: number;
  createdAt: string;
};

function money(n: any, digits = 0) {
  const x = Number(n || 0);
  return x.toLocaleString("sv-SE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

const STATUSES = ["", "PROCESSING", "AWAITING_PAYMENT", "PAID", "PURCHASED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
const PAYMENTS = ["", "UNPAID", "PAID"] as const;

export default function AdminOrders() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("");
  const [paymentStatus, setPaymentStatus] = useState<(typeof PAYMENTS)[number]>("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);

  const [total, setTotal] = useState(0);
  const [orders, setOrders] = useState<Order[]>([]);

  const pages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (status) sp.set("status", status);
      if (paymentStatus) sp.set("paymentStatus", paymentStatus);
      if (from) sp.set("from", from);
      if (to) sp.set("to", to);
      sp.set("page", String(page));
      sp.set("pageSize", String(pageSize));

      const res = await fetch(`/api/admin/orders?${sp.toString()}`, { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "server_error");

      setOrders(data.orders || []);
      setTotal(Number(data.total || 0));
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка"));
    } finally {
      setLoading(false);
    }
  }, [q, status, paymentStatus, from, to, page, pageSize]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [q, status, paymentStatus, from, to]);

  return (
    <div style={{ padding: 18 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 className="ts-h1">Заказы</h1>
          <p className="ts-lead">Фильтры, поиск и полный список заказов.</p>
        </div>
        <div className="ts-btnRow">
          <button className="ts-btn ts-btnGhost" onClick={load} disabled={loading}>Обновить</button>
        </div>
      </div>

      {err && <div className="ts-alert ts-alert-error" style={{ marginTop: 12 }}>{err}</div>}

      <div className="ts-card" style={{ padding: 12, marginTop: 14 }}>
        <div className="ts-formGrid">
          <div className="ts-field">
            <div className="ts-label">Поиск</div>
            <input className="ts-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ID, email, город, трек…" />
          </div>

          <div className="ts-field">
            <div className="ts-label">Статус</div>
            <select className="ts-input" value={status} onChange={(e) => setStatus(e.target.value as any)}>
              <option value="">Все</option>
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
              <option value="">Все</option>
              <option value="UNPAID">UNPAID</option>
              <option value="PAID">PAID</option>
            </select>
          </div>

          <div className="ts-field">
            <div className="ts-label">Дата от</div>
            <input className="ts-input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>

          <div className="ts-field">
            <div className="ts-label">Дата до</div>
            <input className="ts-input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>

          <div className="ts-field">
            <div className="ts-label">На странице</div>
            <select className="ts-input" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
              {[20, 30, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </div>

        <div className="ts-btnRow" style={{ marginTop: 10 }}>
          <button className="ts-btn ts-btnPrimary" onClick={load} disabled={loading}>Применить</button>
          <div style={{ marginLeft: "auto", fontSize: 12, opacity: .75 }}>
            Всего: <b>{money(total)}</b>
          </div>
        </div>
      </div>

      <div className="ts-divider" />

      {loading ? (
        <p className="ts-lead">Загрузка…</p>
      ) : (
        <div className="ts-card" style={{ padding: 12, overflowX: "auto" }}>
          {orders.length === 0 ? (
            <div className="ts-empty">Нет заказов по заданным фильтрам.</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", fontSize: 12, opacity: .75 }}>
                  <th style={{ padding: "8px 6px" }}>ID</th>
                  <th style={{ padding: "8px 6px" }}>Клиент</th>
                  <th style={{ padding: "8px 6px" }}>Статус</th>
                  <th style={{ padding: "8px 6px" }}>Оплата</th>
                  <th style={{ padding: "8px 6px" }}>Доставка</th>
                  <th style={{ padding: "8px 6px" }}>Итого</th>
                  <th style={{ padding: "8px 6px" }}>Создан</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} style={{ borderTop: "1px solid rgba(47,42,38,.10)" }}>
                    <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>
                      <Link className="ts-link" href={`/admin/orders/${o.id}`}>{o.id.slice(0, 8)}…</Link>
                      {o.trackingNumber ? <div style={{ fontSize: 12, opacity: .75 }}>Трек: {o.trackingNumber}</div> : null}
                    </td>
                    <td style={{ padding: "10px 6px" }}>
                      <div style={{ fontWeight: 650 }}>{o.firstName} {o.lastName}</div>
                      <div style={{ fontSize: 12, opacity: .75 }}>{o.email}</div>
                    </td>
                    <td style={{ padding: "10px 6px" }}><span className="ts-badge">{o.status}</span></td>
                    <td style={{ padding: "10px 6px" }}><span className="ts-badge">{o.paymentStatus}</span></td>
                    <td style={{ padding: "10px 6px" }}>
                      <div style={{ fontSize: 12, opacity: .75 }}>{o.npCity || "—"}</div>
                      <div style={{ fontSize: 12, opacity: .75 }}>{o.npBranch}</div>
                    </td>
                    <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>
                      <div><b>{money(o.totalSek)}</b> SEK</div>
                      <div style={{ fontSize: 12, opacity: .75 }}>{money(o.totalUsd)} USD</div>
                    </td>
                    <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>{new Date(o.createdAt).toLocaleString("sv-SE")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="ts-divider" />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div style={{ fontSize: 12, opacity: .75 }}>
              Страница {page} из {pages}
            </div>
            <div className="ts-btnRow">
              <button className="ts-btn ts-btnGhost" onClick={() => setPage(1)} disabled={page === 1}>⏮</button>
              <button className="ts-btn ts-btnGhost" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>←</button>
              <button className="ts-btn ts-btnGhost" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages}>→</button>
              <button className="ts-btn ts-btnGhost" onClick={() => setPage(pages)} disabled={page === pages}>⏭</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
