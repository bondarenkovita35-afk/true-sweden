"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { clearAllOrderStorage } from "@/lib/orderStorage";

export default function LoginClient() {
  const r = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "/account";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setErr(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data?.error || "login_failed");
      }

      clearAllOrderStorage();
      r.push(next);
    } catch (e: any) {
      const map: Record<string, string> = {
        missing_fields: "Заповніть email та пароль",
        invalid_credentials: "Невірний email або пароль",
        email_not_verified: "Підтвердіть email (перевірте пошту)",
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
          <h1 className="ts-h1">Вхід</h1>

          <p className="ts-lead">
            Увійдіть, щоб бачити ваші замовлення та статус.
          </p>

          <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
            <div
              style={{
                display: "grid",
                gap: 10,
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              }}
            >
              <input
                className="ts-input"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <input
                className="ts-input"
                placeholder="Пароль"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {err && (
              <div
                className="ts-empty"
                style={{
                  borderStyle: "solid",
                  borderColor: "rgba(211,47,47,.35)",
                }}
              >
                ⚠️ {err}
              </div>
            )}

            <div className="ts-btnRow">
              <button
                className="ts-btn ts-btnPrimary"
                type="button"
                onClick={submit}
                disabled={loading}
              >
                {loading ? "..." : "Увійти"}
              </button>

              {/* 🔥 Google login */}
              <a className="ts-btn ts-btnGhost" href="/api/auth/google/start">
                Увійти через Google
              </a>

              <Link className="ts-btn ts-btnGhost" href="/register">
                Реєстрація
              </Link>

              <Link className="ts-btn ts-btnGhost" href="/forgot-password">
                Забули пароль?
              </Link>

              <Link className="ts-btn ts-btnGhost" href="/order">
                До замовлення
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}