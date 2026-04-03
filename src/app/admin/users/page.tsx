"use client";

import { useCallback, useEffect, useState } from "react";
import TopUpRequests from "@/components/admin/TopUpRequests";

type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: "USER" | "ADMIN";
  isBlocked: boolean;
  aiCredits: number;
  createdAt: string;
};

export default function AdminUsers() {
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [creditsEdit, setCreditsEdit] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      const res = await fetch(`/api/admin/users?${sp.toString()}`, { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "server_error");
      setUsers(data.users || []);
      const map: Record<string, string> = {};
      for (const u of (data.users || []) as User[]) map[u.id] = String(u.aiCredits ?? 0);
      setCreditsEdit(map);
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка"));
    } finally {
      setLoading(false);
    }
  }, [q]);

  async function patch(id: string, body: any) {
    setErr(null);
    setSavingId(id);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "server_error");
      setUsers((prev) => prev.map((u) => (u.id === id ? data.user : u)));
      if (data?.user?.aiCredits !== undefined) {
        setCreditsEdit((p) => ({ ...p, [id]: String(data.user.aiCredits) }));
      }
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка"));
    } finally {
      setSavingId(null);
    }
  }

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ padding: 18 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 className="ts-h1">Пользователи</h1>
          <p className="ts-lead">Роли, блокировки, поиск.</p>
        </div>
        <div className="ts-btnRow">
          <button className="ts-btn ts-btnGhost" onClick={load} disabled={loading}>Обновить</button>
        </div>
      </div>

      {err && <div className="ts-alert ts-alert-error" style={{ marginTop: 12 }}>{err}</div>}

      <div className="ts-card" style={{ padding: 12, marginTop: 14 }}>
        <div className="ts-field">
          <div className="ts-label">Поиск</div>
          <input className="ts-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="email / имя / фамилия" />
        </div>
        <div className="ts-btnRow" style={{ marginTop: 10 }}>
          <button className="ts-btn ts-btnPrimary" onClick={load} disabled={loading}>Найти</button>
        </div>
      </div>

      <div className="ts-divider" />

      <TopUpRequests />

      <div className="ts-divider" />

      {loading ? (
        <p className="ts-lead">Загрузка…</p>
      ) : (
        <div className="ts-card" style={{ padding: 12, overflowX: "auto" }}>
          {users.length === 0 ? (
            <div className="ts-empty">Пользователи не найдены.</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", fontSize: 12, opacity: .75 }}>
                  <th style={{ padding: "8px 6px" }}>Email</th>
                  <th style={{ padding: "8px 6px" }}>Имя</th>
                  <th style={{ padding: "8px 6px" }}>Роль</th>
                  <th style={{ padding: "8px 6px" }}>AI credits</th>
                  <th style={{ padding: "8px 6px" }}>Блок</th>
                  <th style={{ padding: "8px 6px" }}>Создан</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={{ borderTop: "1px solid rgba(47,42,38,.10)" }}>
                    <td style={{ padding: "10px 6px" }}>
                      <div style={{ fontWeight: 650 }}>{u.email}</div>
                      <div style={{ fontSize: 12, opacity: .75 }}>{u.phone}</div>
                    </td>
                    <td style={{ padding: "10px 6px" }}>{u.firstName} {u.lastName}</td>
                    <td style={{ padding: "10px 6px" }}>
                      <select
                        className="ts-input"
                        style={{ minWidth: 170 }}
                        value={u.role}
                        disabled={savingId === u.id}
                        onChange={(e) => patch(u.id, { role: e.target.value })}
                      >
                        <option value="USER">USER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>

                    <td style={{ padding: "10px 6px" }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <input
                          className="ts-input"
                          style={{ width: 110 }}
                          inputMode="numeric"
                          value={creditsEdit[u.id] ?? String(u.aiCredits ?? 0)}
                          onChange={(e) => setCreditsEdit((p) => ({ ...p, [u.id]: e.target.value }))}
                          disabled={savingId === u.id}
                        />
                        <button
                          className="ts-btn ts-btnGhost"
                          style={{ padding: "8px 10px" }}
                          disabled={savingId === u.id}
                          onClick={() => {
                            const v = Number(creditsEdit[u.id] ?? u.aiCredits ?? 0);
                            if (!Number.isFinite(v) || v < 0) return alert("Неверное число");
                            patch(u.id, { aiCredits: Math.floor(v) });
                          }}
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: "10px 6px" }}>
                      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input
                          type="checkbox"
                          checked={u.isBlocked}
                          disabled={savingId === u.id}
                          onChange={(e) => patch(u.id, { isBlocked: e.target.checked })}
                        />
                        <span style={{ fontSize: 12, opacity: .8 }}>{u.isBlocked ? "blocked" : "active"}</span>
                      </label>
                    </td>
                    <td style={{ padding: "10px 6px", whiteSpace: "nowrap" }}>{new Date(u.createdAt).toLocaleDateString("sv-SE")}</td>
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
