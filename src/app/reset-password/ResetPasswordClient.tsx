"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

export default function ResetPasswordClient() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const email = sp.get("email") || "";

  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setErr(null);
    setMsg(null);
  }, [token, email]);

  const submit = async () => {
    setLoading(true);
    setErr(null);
    setMsg(null);

    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, email, newPassword }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data?.error || "error");
      setLoading(false);
      return;
    }

    setMsg("✅ Пароль змінено. Тепер можна увійти.");
    setLoading(false);
  };

  return (
    <div className="ts-page ts-stores">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h2">Скидання пароля</h1>

          {!token || !email ? (
            <p className="ts-muted">Невірне посилання.</p>
          ) : (
            <>
              <input
                className="ts-input"
                placeholder="Новий пароль"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                type="password"
              />

              <div className="ts-btnRow" style={{ marginTop: 12 }}>
                <button className="ts-btn ts-btnPrimary" type="button" onClick={submit} disabled={loading}>
                  {loading ? "..." : "Змінити"}
                </button>
                <Link className="ts-btn ts-btnGhost" href="/login">
                  Логін
                </Link>
              </div>

              {msg ? <p style={{ marginTop: 10 }}>{msg}</p> : null}
              {err ? <p style={{ marginTop: 10 }} className="ts-muted">Код: {err}</p> : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
