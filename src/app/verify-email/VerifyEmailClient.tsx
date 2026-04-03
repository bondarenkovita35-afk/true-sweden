"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

export default function VerifyEmailClient() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const email = sp.get("email") || "";

  const [status, setStatus] = useState<"loading" | "ok" | "fail">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, email }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "error");
        setStatus("fail");
        return;
      }
      setStatus("ok");
    };
    run();
  }, [token, email]);

  return (
    <div className="ts-page ts-stores">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h2">Підтвердження email</h1>

          {status === "loading" ? <p className="ts-muted">Перевіряємо...</p> : null}

          {status === "ok" ? (
            <>
              <p>✅ Email підтверджено. Тепер можна увійти.</p>
              <div style={{ marginTop: 12 }}>
                <Link className="ts-btn ts-btnPrimary" href="/login">
                  Увійти
                </Link>
              </div>
            </>
          ) : null}

          {status === "fail" ? (
            <>
              <p>❌ Не вдалося підтвердити.</p>
              <p className="ts-muted">Код: {error}</p>
              <div style={{ marginTop: 12 }}>
                <Link className="ts-btn ts-btnGhost" href="/login">
                  Назад
                </Link>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
