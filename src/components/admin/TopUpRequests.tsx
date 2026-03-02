"use client";

import { useEffect, useState } from "react";

type Req = {
  id: string;
  userId: string;
  userEmail: string;
  credits: number;
  pack: string;
  status: string;
  createdAt: string;
  note?: string | null;
};

export default function TopUpRequests() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Req[]>([]);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/tryon/topups?status=PENDING");
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.message || "Failed to load");
      setRows(json?.requests || []);
    } catch (e: any) {
      setErr(e?.message || "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function act(id: string, action: "APPROVE" | "DECLINE") {
    if (!confirm(action === "APPROVE" ? "Зарахувати кредити?" : "Відхилити заявку?")) return;
    const res = await fetch(`/api/admin/tryon/topups/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(json?.message || "Помилка");
      return;
    }
    await load();
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="ts-card" style={{ padding: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <h2 className="ts-h2" style={{ margin: 0 }}>
          Заявки на поповнення AI-кредитів
        </h2>
        <button className="ts-btn ts-btnGhost" onClick={load} disabled={loading}>
          Оновити
        </button>
      </div>

      {loading ? (
        <div className="ts-empty">Завантаження…</div>
      ) : err ? (
        <div className="ts-empty">Помилка: {err}</div>
      ) : rows.length === 0 ? (
        <div className="ts-empty">Немає заявок.</div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: "8px 6px" }}>Клієнт</th>
                <th style={{ textAlign: "left", padding: "8px 6px" }}>Пакет</th>
                <th style={{ textAlign: "left", padding: "8px 6px" }}>Кредити</th>
                <th style={{ textAlign: "left", padding: "8px 6px" }}>Коли</th>
                <th style={{ textAlign: "right", padding: "8px 6px" }}>Дії</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderTop: "1px solid rgba(47,42,38,.12)" }}>
                  <td style={{ padding: "10px 6px" }}>
                    <div style={{ fontWeight: 650 }}>{r.userEmail}</div>
                    {r.note ? <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>{r.note}</div> : null}
                  </td>
                  <td style={{ padding: "10px 6px" }}>{r.pack}</td>
                  <td style={{ padding: "10px 6px" }}>{r.credits}</td>
                  <td style={{ padding: "10px 6px" }}>{new Date(r.createdAt).toLocaleString()}</td>
                  <td style={{ padding: "10px 6px", textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 8 }}>
                      <button className="ts-btn ts-btnPrimary" onClick={() => act(r.id, "APPROVE")}>Зарахувати</button>
                      <button className="ts-btn ts-btnGhost" onClick={() => act(r.id, "DECLINE")}>Відхилити</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
