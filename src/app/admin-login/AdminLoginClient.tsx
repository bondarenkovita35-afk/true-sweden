"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

export default function AdminLoginClient() {
  const r = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Если админ-сессия уже есть — сразу в админку
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/auth/ping", { cache: "no-store" });
        if (!cancelled && res.ok) r.replace("/admin");
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [r]);

  async function submit() {
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "login_failed");
      r.push(next);
    } catch (e: any) {
      const map: Record<string, string> = {
        missing_fields: "Заповніть email та пароль",
        invalid_credentials: "Невірний email або пароль",
        email_not_verified: "Підтвердіть email (перевірте пошту)",
        not_admin: "Цей акаунт не має прав адміністратора",
        login_failed: "Не вдалося увійти",
      };
      setErr(map[String(e?.message || "")] || "Не вдалося увійти");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ts-page ts-stores">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h1">Admin Login</h1>
          <p className="ts-lead">Закритий вхід для адміністратора. Користувачам це не показуємо.</p>

          <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
            <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              <input className="ts-input" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <input className="ts-input" placeholder="Пароль" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>

            {err ? (
              <div className="ts-empty" style={{ borderStyle: "solid", borderColor: "rgba(211,47,47,.35)" }}>
                ⚠️ {err}
              </div>
            ) : null}

            <div className="ts-btnRow">
              <button className="ts-btn ts-btnPrimary" type="button" onClick={submit} disabled={loading}>
                {loading ? "..." : "Увійти як адмін"}
              </button>
              <Link className="ts-btn ts-btnGhost" href="/">
                На сайт
              </Link>
            </div>

            <div className="ts-muted" style={{ fontSize: 12 }}>
              Порада: збережи посилання <b>/admin-login</b> у закладки.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
