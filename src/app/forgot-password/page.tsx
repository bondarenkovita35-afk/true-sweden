"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    setMsg(null);

    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    await res.json().catch(() => ({}));
    setMsg("Якщо email існує — ми надіслали посилання для відновлення.");
    setLoading(false);
  };

  return (
    <div className="ts-page ts-stores">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h2">Забули пароль?</h1>
          <p className="ts-muted">Вкажіть email — ми надішлемо посилання для скидання.</p>

          <input
            className="ts-input"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
          />

          <div className="ts-btnRow" style={{ marginTop: 12 }}>
            <button className="ts-btn ts-btnPrimary" type="button" onClick={submit} disabled={loading}>
              {loading ? "..." : "Надіслати"}
            </button>
            <Link className="ts-btn ts-btnGhost" href="/login">
              Назад
            </Link>
          </div>

          {msg ? <p style={{ marginTop: 10 }} className="ts-muted">{msg}</p> : null}
        </div>
      </div>
    </div>
  );
}
