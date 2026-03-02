"use client";

import { useEffect, useState } from "react";

type Settings = {
  siteName: string;
  contactEmail: string;
  serviceFeeSek: number;
  defaultDutyRate: number;
  defaultSekToUsd: number;
  defaultSekToUah: number;
};

export default function AdminSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [s, setS] = useState<Settings | null>(null);

  async function load() {
    setErr(null);
    setOk(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "server_error");
      setS(data.settings);
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка"));
    } finally {
      setLoading(false);
    }
  }

  async function save() {
    if (!s) return;
    setErr(null);
    setOk(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(s),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "server_error");
      setS(data.settings);
      setOk("Сохранено ✅");
    } catch (e: any) {
      setErr(String(e?.message || "Ошибка"));
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div style={{ padding: 18 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 className="ts-h1">Настройки</h1>
          <p className="ts-lead">Базовые настройки, которые можно использовать как дефолты при расчётах.</p>
        </div>
        <div className="ts-btnRow">
          <button className="ts-btn ts-btnGhost" onClick={load} disabled={loading}>Обновить</button>
          <button className="ts-btn ts-btnPrimary" onClick={save} disabled={saving || loading || !s}>Сохранить</button>
        </div>
      </div>

      {err && <div className="ts-alert ts-alert-error" style={{ marginTop: 12 }}>{err}</div>}
      {ok && <div className="ts-alert ts-alert-success" style={{ marginTop: 12 }}>{ok}</div>}

      {loading || !s ? (
        <p className="ts-lead">Загрузка…</p>
      ) : (
        <div className="ts-card" style={{ padding: 12, marginTop: 14 }}>
          <div className="ts-formGrid">
            <div className="ts-field">
              <div className="ts-label">Название сайта</div>
              <input className="ts-input" value={s.siteName} onChange={(e) => setS((p) => p ? ({ ...p, siteName: e.target.value }) : p)} />
            </div>
            <div className="ts-field">
              <div className="ts-label">Контактный email</div>
              <input className="ts-input" value={s.contactEmail} onChange={(e) => setS((p) => p ? ({ ...p, contactEmail: e.target.value }) : p)} />
            </div>
            <div className="ts-field">
              <div className="ts-label">Service fee (SEK)</div>
              <input className="ts-input" value={s.serviceFeeSek} onChange={(e) => setS((p) => p ? ({ ...p, serviceFeeSek: Number(e.target.value) }) : p)} />
            </div>
            <div className="ts-field">
              <div className="ts-label">Default duty rate</div>
              <input className="ts-input" value={s.defaultDutyRate} onChange={(e) => setS((p) => p ? ({ ...p, defaultDutyRate: Number(e.target.value) }) : p)} />
            </div>
            <div className="ts-field">
              <div className="ts-label">Default SEK→USD</div>
              <input className="ts-input" value={s.defaultSekToUsd} onChange={(e) => setS((p) => p ? ({ ...p, defaultSekToUsd: Number(e.target.value) }) : p)} />
            </div>
            <div className="ts-field">
              <div className="ts-label">Default SEK→UAH</div>
              <input className="ts-input" value={s.defaultSekToUah} onChange={(e) => setS((p) => p ? ({ ...p, defaultSekToUah: Number(e.target.value) }) : p)} />
            </div>
          </div>
          <div className="ts-divider" />
          <div style={{ fontSize: 12, opacity: .75 }}>
            Примечание: заказы уже хранят “снимок” расчётов (goods/service/shipping/duty/курс), поэтому цифры в кабинете клиента не “прыгают”.
          </div>
        </div>
      )}
    </div>
  );
}
