"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearAllOrderStorage } from "@/lib/orderStorage";

export default function RegisterPage() {
  const r = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, phone, email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "register_failed");
      clearAllOrderStorage();
      r.push("/account");
    } catch (e: any) {
      const map: Record<string, string> = {
        email_invalid: "Невірний email",
        password_short: "Пароль має бути мінімум 6 символів",
        name_required: "Вкажіть імʼя та прізвище",
        email_taken: "Цей email вже зареєстрований",
        register_failed: "Не вдалося зареєструватися",
      };
      setErr(map[String(e?.message || "")] || "Не вдалося зареєструватися");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ts-page ts-stores">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h1">Реєстрація</h1>
          <p className="ts-lead">Створіть акаунт, щоб бачити статус замовлень.</p>

          <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
            <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              <input className="ts-input" placeholder="Імʼя" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              <input className="ts-input" placeholder="Прізвище" value={lastName} onChange={(e) => setLastName(e.target.value)} />
              <input className="ts-input" placeholder="Телефон" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <input className="ts-input" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <input className="ts-input" placeholder="Пароль (мін. 6)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>

            {err ? <div className="ts-empty" style={{ borderStyle: "solid", borderColor: "rgba(211,47,47,.35)" }}>⚠️ {err}</div> : null}

            <div className="ts-btnRow">
              <button className="ts-btn ts-btnPrimary" type="button" onClick={submit} disabled={loading}>
                {loading ? "..." : "Створити акаунт"}
              </button>
              <Link className="ts-btn ts-btnGhost" href="/login">
                Вхід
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
