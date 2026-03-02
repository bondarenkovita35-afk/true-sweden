"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Row = {
  id: string;
  orderId: string;
  status: string;
  feeEur: number;
  feePaid: boolean;
  reason?: string | null;
  adminNote?: string | null;
  createdAt: string;
  updatedAt: string;
  user: { id: string; email: string; firstName?: string | null; lastName?: string | null; phone?: string | null };
  orderStatus: string;
  paymentStatus: string;
  totalEur: number;
  itemsCount: number;
};

const STATUS = ["ALL", "REQUESTED", "APPROVED", "REJECTED", "REFUNDED"] as const;

export default function AdminReturnsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [status, setStatus] = useState<(typeof STATUS)[number]>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      qs.set("status", status);
      const res = await fetch(`/api/admin/returns?${qs.toString()}`, { credentials: "include" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed");
      setRows(json.data || []);
    } catch (e: any) {
      setError(e?.message || "Error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const summary = useMemo(() => {
    const total = rows.length;
    const requested = rows.filter((r) => r.status === "REQUESTED").length;
    const approved = rows.filter((r) => r.status === "APPROVED").length;
    return { total, requested, approved };
  }, [rows]);

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>Returns</h1>
          <div style={{ opacity: 0.8, marginTop: 6 }}>
            Total: <b>{summary.total}</b> • Requested: <b>{summary.requested}</b> • Approved: <b>{summary.approved}</b>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <select value={status} onChange={(e) => setStatus(e.target.value as any)} style={{ padding: "10px 12px", borderRadius: 10 }}>
            {STATUS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button onClick={load} style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(0,0,0,.15)", background: "white" }}>
            Refresh
          </button>
        </div>
      </div>

      {loading && <div style={{ marginTop: 16 }}>Loading…</div>}
      {error && <div style={{ marginTop: 16, color: "crimson" }}>{error}</div>}

      {!loading && !error && (
        <div style={{ marginTop: 18, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid rgba(0,0,0,.12)" }}>
                <th style={{ padding: 10 }}>Created</th>
                <th style={{ padding: 10 }}>Order</th>
                <th style={{ padding: 10 }}>Customer</th>
                <th style={{ padding: 10 }}>Return status</th>
                <th style={{ padding: 10 }}>Fee</th>
                <th style={{ padding: 10 }}>Order status</th>
                <th style={{ padding: 10 }}>Payment</th>
                <th style={{ padding: 10 }}>Items</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderBottom: "1px solid rgba(0,0,0,.08)" }}>
                  <td style={{ padding: 10, whiteSpace: "nowrap" }}>{new Date(r.createdAt).toLocaleString()}</td>
                  <td style={{ padding: 10, whiteSpace: "nowrap" }}>
                    <Link href={`/admin/orders/${r.orderId}`} style={{ textDecoration: "underline" }}>
                      {r.orderId.slice(0, 8)}…
                    </Link>
                  </td>
                  <td style={{ padding: 10 }}>
                    <div style={{ fontWeight: 600 }}>{(r.user.firstName || "") + " " + (r.user.lastName || "")}</div>
                    <div style={{ opacity: 0.85, fontSize: 13 }}>{r.user.email}</div>
                  </td>
                  <td style={{ padding: 10 }}>
                    <div style={{ fontWeight: 700 }}>{r.status}</div>
                    {r.reason && <div style={{ opacity: 0.85, fontSize: 13 }}>Reason: {r.reason}</div>}
                  </td>
                  <td style={{ padding: 10, whiteSpace: "nowrap" }}>
                    {r.feeEur}€ • {r.feePaid ? "paid" : "not paid"}
                  </td>
                  <td style={{ padding: 10 }}>{r.orderStatus}</td>
                  <td style={{ padding: 10 }}>{r.paymentStatus}</td>
                  <td style={{ padding: 10, whiteSpace: "nowrap" }}>{r.itemsCount}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ padding: 16, opacity: 0.75 }}>
                    No return requests yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
