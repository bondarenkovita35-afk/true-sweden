"use client";

import { useEffect, useState } from "react";

type Shop = {
  id: string;
  name: string;
  url: string;
  isActive: boolean;
  sortOrder: number;
};

export default function AdminShops() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [draft, setDraft] = useState({ name: "", url: "", sortOrder: 0, isActive: true });

  async function load() {
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/shops", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "server_error");
      setShops(data.shops || []);
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка"));
    } finally {
      setLoading(false);
    }
  }

  async function create() {
    setErr(null);
    try {
      const res = await fetch("/api/admin/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "server_error");
      setDraft({ name: "", url: "", sortOrder: 0, isActive: true });
      setShops((prev) => [data.shop, ...prev].sort((a, b) => a.sortOrder - b.sortOrder));
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка"));
    }
  }

  async function patch(id: string, body: any) {
    setErr(null);
    try {
      const res = await fetch(`/api/admin/shops/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "server_error");
      setShops((prev) => prev.map((s) => (s.id === id ? data.shop : s)));
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка"));
    }
  }

  async function del(id: string) {
    if (!confirm("Удалить магазин?")) return;
    setErr(null);
    try {
      const res = await fetch(`/api/admin/shops/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "server_error");
      setShops((prev) => prev.filter((s) => s.id !== id));
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка"));
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div style={{ padding: 18 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 className="ts-h1">Магазины</h1>
          <p className="ts-lead">Список магазинов для удобства и стандартизации ссылок.</p>
        </div>
        <div className="ts-btnRow">
          <button className="ts-btn ts-btnGhost" onClick={load} disabled={loading}>Обновить</button>
        </div>
      </div>

      {err && <div className="ts-alert ts-alert-error" style={{ marginTop: 12 }}>{err}</div>}

      <div className="ts-card" style={{ padding: 12, marginTop: 14 }}>
        <h2 className="ts-h2">Добавить магазин</h2>
        <div className="ts-formGrid">
          <div className="ts-field">
            <div className="ts-label">Название</div>
            <input className="ts-input" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
          </div>
          <div className="ts-field">
            <div className="ts-label">URL</div>
            <input className="ts-input" value={draft.url} onChange={(e) => setDraft((d) => ({ ...d, url: e.target.value }))} />
          </div>
          <div className="ts-field">
            <div className="ts-label">Порядок</div>
            <input className="ts-input" value={draft.sortOrder} onChange={(e) => setDraft((d) => ({ ...d, sortOrder: Number(e.target.value) }))} />
          </div>
          <div className="ts-field">
            <div className="ts-label">Активен</div>
            <select className="ts-input" value={String(draft.isActive)} onChange={(e) => setDraft((d) => ({ ...d, isActive: e.target.value === "true" }))}>
              <option value="true">да</option>
              <option value="false">нет</option>
            </select>
          </div>
        </div>
        <div className="ts-btnRow" style={{ marginTop: 10 }}>
          <button className="ts-btn ts-btnPrimary" onClick={create}>Добавить</button>
        </div>
      </div>

      <div className="ts-divider" />

      {loading ? (
        <p className="ts-lead">Загрузка…</p>
      ) : (
        <div className="ts-card" style={{ padding: 12, overflowX: "auto" }}>
          {shops.length === 0 ? (
            <div className="ts-empty">Магазинов пока нет.</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", fontSize: 12, opacity: .75 }}>
                  <th style={{ padding: "8px 6px" }}>Порядок</th>
                  <th style={{ padding: "8px 6px" }}>Название</th>
                  <th style={{ padding: "8px 6px" }}>URL</th>
                  <th style={{ padding: "8px 6px" }}>Активен</th>
                  <th style={{ padding: "8px 6px" }}></th>
                </tr>
              </thead>
              <tbody>
                {shops.map((s) => (
                  <tr key={s.id} style={{ borderTop: "1px solid rgba(47,42,38,.10)" }}>
                    <td style={{ padding: "10px 6px" }}>
                      <input className="ts-input" style={{ maxWidth: 90 }} value={s.sortOrder} onChange={(e) => patch(s.id, { sortOrder: Number(e.target.value) })} />
                    </td>
                    <td style={{ padding: "10px 6px" }}>
                      <input className="ts-input" value={s.name} onChange={(e) => patch(s.id, { name: e.target.value })} />
                    </td>
                    <td style={{ padding: "10px 6px" }}>
                      <input className="ts-input" value={s.url} onChange={(e) => patch(s.id, { url: e.target.value })} />
                    </td>
                    <td style={{ padding: "10px 6px" }}>
                      <select className="ts-input" value={String(s.isActive)} onChange={(e) => patch(s.id, { isActive: e.target.value === "true" })}>
                        <option value="true">да</option>
                        <option value="false">нет</option>
                      </select>
                    </td>
                    <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>
                      <button className="ts-btn ts-btnGhost" onClick={() => del(s.id)}>Удалить</button>
                    </td>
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
