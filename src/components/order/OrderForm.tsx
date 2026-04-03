"use client";

import { useEffect, useState } from "react";
import { loadOrder, saveOrder, defaultForm, type OrderFormState } from "../../lib/orderStorage";

export default function OrderForm() {
  const [form, setForm] = useState<OrderFormState>(defaultForm);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const st = loadOrder();
    setForm(st.form || defaultForm);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveOrder({ form });
  }, [form, hydrated]);

  const onChange = (k: keyof OrderFormState, v: string) => setForm((s) => ({ ...s, [k]: v }));

  const inputStyle = {
    width: "100%",
    padding: 12,
    borderRadius: 14,
    border: "1px solid rgba(47,42,38,.14)",
    background: "rgba(245,236,226,.40)",
  } as const;

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <input placeholder="Ім’я *" value={form.firstName} onChange={(e) => onChange("firstName", e.target.value)} style={inputStyle} />
        <input placeholder="Прізвище *" value={form.lastName} onChange={(e) => onChange("lastName", e.target.value)} style={inputStyle} />
        <input placeholder="Телефон *" value={form.phone} onChange={(e) => onChange("phone", e.target.value)} style={inputStyle} />
        <input placeholder="Email *" value={form.email} onChange={(e) => onChange("email", e.target.value)} style={inputStyle} />
        <input placeholder="Місто (Нова Пошта) *" value={form.npCity} onChange={(e) => onChange("npCity", e.target.value)} style={inputStyle} />
        <input
          placeholder="Нова Пошта: № відділення/поштомату *"
          value={form.npBranch}
          onChange={(e) => onChange("npBranch", e.target.value)}
          style={inputStyle}
        />
      </div>

      <textarea
        placeholder="Коментар (необов’язково)"
        value={form.comment}
        onChange={(e) => onChange("comment", e.target.value)}
        style={{ ...inputStyle, minHeight: 90, paddingTop: 10 }}
      />

      <div style={{ fontSize: 12, color: "rgba(47,42,38,.62)", lineHeight: 1.6 }}>
        ✅ Форма зберігається автоматично — навіть якщо ти підеш на іншу сторінку або на сайт магазину.
      </div>
    </div>
  );
}
