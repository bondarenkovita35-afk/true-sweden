"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Stats = {
  ordersTotal: number;
  ordersToday: number;
  pending: number;
  paid: number;
  usersTotal: number;
  revenueSek: number;
  revenueUsd: number;
  profitSek: number;
};

type RecentOrder = {
  id: string;
  publicNumber: string;
  createdAt: string;
  status: string;
  paymentStatus: string;
  totalSek: number;
  totalUsd: number;
  firstName: string;
  lastName: string;
  email: string;
};

function money(n: any, digits = 0) {
  const x = Number(n || 0);
  return x.toLocaleString("sv-SE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<RecentOrder[]>([]);

  async function load() {
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "server_error");
      setStats(data.stats || null);
      setRecent(data.recent || []);
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div style={{ padding: 18 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 className="ts-h1">Админ-панель</h1>
          <p className="ts-lead">Операционная панель: заказы, деньги, клиенты, статус обработки.</p>
        </div>
        <div className="ts-btnRow">
          <button className="ts-btn ts-btnGhost" onClick={load} disabled={loading}>Обновить</button>
          <Link className="ts-btn ts-btnPrimary" href="/admin/orders">Открыть заказы</Link>
        </div>
      </div>

      {err && <div className="ts-alert ts-alert-error" style={{ marginTop: 12 }}>{err}</div>}

      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(4, minmax(0, 1fr))", marginTop: 14 }}>
        <div className="ts-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, opacity: .7 }}>Заказы всего</div>
          <div style={{ fontSize: 26, fontWeight: 850, marginTop: 8 }}>{stats ? money(stats.ordersTotal) : "—"}</div>
          <div style={{ fontSize: 12, opacity: .7, marginTop: 8 }}>Сегодня: {stats ? money(stats.ordersToday) : "—"}</div>
        </div>
        <div className="ts-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, opacity: .7 }}>В ожидании</div>
          <div style={{ fontSize: 26, fontWeight: 850, marginTop: 8 }}>{stats ? money(stats.pending) : "—"}</div>
          <div style={{ fontSize: 12, opacity: .7, marginTop: 8 }}>Оплачено: {stats ? money(stats.paid) : "—"}</div>
        </div>
        <div className="ts-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, opacity: .7 }}>Выручка (SEK)</div>
          <div style={{ fontSize: 26, fontWeight: 850, marginTop: 8 }}>{stats ? money(stats.revenueSek) : "—"}</div>
          <div style={{ fontSize: 12, opacity: .7, marginTop: 8 }}>USD: {stats ? money(stats.revenueUsd) : "—"}</div>
        </div>
        <div className="ts-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, opacity: .7 }}>Прибыль (SEK)</div>
          <div style={{ fontSize: 26, fontWeight: 850, marginTop: 8 }}>{stats ? money(stats.profitSek) : "—"}</div>
          <div style={{ fontSize: 12, opacity: .7, marginTop: 8 }}>Клиентов: {stats ? money(stats.usersTotal) : "—"}</div>
        </div>
      </div>

      <div className="ts-divider" />

      <h2 className="ts-h2">Последние заказы</h2>

      {loading ? (
        <p className="ts-lead">Загрузка…</p>
      ) : (
        <div className="ts-card" style={{ padding: 12, overflowX: "auto" }}>
          {recent.length === 0 ? (
            <div className="ts-empty">Нет заказов.</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", fontSize: 12, opacity: .75 }}>
                  <th style={{ padding: "8px 6px" }}>Заказ</th>
                  <th style={{ padding: "8px 6px" }}>Клиент</th>
                  <th style={{ padding: "8px 6px" }}>Статус</th>
                  <th style={{ padding: "8px 6px" }}>Оплата</th>
                  <th style={{ padding: "8px 6px" }}>Итого SEK</th>
                  <th style={{ padding: "8px 6px" }}>Дата</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} style={{ borderTop: "1px solid rgba(47,42,38,.10)" }}>
                    <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>
                      <Link className="ts-link" href={`/admin/orders/${o.id}`}>{o.publicNumber}</Link>
                    </td>
                    <td style={{ padding: "10px 6px" }}>
                      <div style={{ fontWeight: 650 }}>{o.firstName} {o.lastName}</div>
                      <div style={{ fontSize: 12, opacity: .75 }}>{o.email}</div>
                    </td>
                    <td style={{ padding: "10px 6px" }}><span className="ts-badge">{o.status}</span></td>
                    <td style={{ padding: "10px 6px" }}><span className="ts-badge">{o.paymentStatus}</span></td>
                    <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>{money(o.totalSek)}</td>
                    <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>{new Date(o.createdAt).toLocaleString("sv-SE")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
