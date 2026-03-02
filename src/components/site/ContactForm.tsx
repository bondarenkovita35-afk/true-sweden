"use client";

import { useState } from "react";

type Status = "idle" | "sending" | "sent" | "error";

export default function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as any;
        throw new Error(data?.error || "send_failed");
      }

      setStatus("sent");
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (err: any) {
      setStatus("error");
      setError(err?.message || "send_failed");
    }
  }

  return (
    <form onSubmit={onSubmit} className="ts-form" style={{ display: "grid", gap: 12 }}>
      <div className="ts-formRow" style={{ display: "grid", gap: 6 }}>
        <label className="ts-label">Ім’я</label>
        <input className="ts-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ваше ім’я" />
      </div>

      <div className="ts-formRow" style={{ display: "grid", gap: 6 }}>
        <label className="ts-label">Email</label>
        <input
          className="ts-input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          required
        />
      </div>

      <div className="ts-formRow" style={{ display: "grid", gap: 6 }}>
        <label className="ts-label">Тема</label>
        <input className="ts-input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Наприклад: питання по замовленню" />
      </div>

      <div className="ts-formRow" style={{ display: "grid", gap: 6 }}>
        <label className="ts-label">Повідомлення</label>
        <textarea
          className="ts-input"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Опишіть коротко, що потрібно…"
          rows={5}
          required
        />
      </div>

      <button className="ts-btn ts-btnPrimary" type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Надсилаємо…" : "Надіслати"}
      </button>

      {status === "sent" ? <div className="ts-note">✅ Повідомлення надіслано. Ми відповімо якнайшвидше.</div> : null}
      {status === "error" ? <div className="ts-note">❌ Помилка: {error}</div> : null}
    </form>
  );
}
