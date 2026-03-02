"use client";

type Props = {
  status?: string;
  paymentStatus?: string;
  shippedAt?: string | null;
  deliveredAt?: string | null;
};

function stepDone(step: string, o: Props) {
  if (step === "created") return true;
  if (step === "paid") return String(o.paymentStatus) === "PAID";
  if (step === "processed") return String(o.status) === "COMPLETED" || String(o.status) === "PENDING";
  if (step === "shipped") return !!o.shippedAt;
  if (step === "delivered") return !!o.deliveredAt;
  return false;
}

export default function OrderProgress(props: Props) {
  const steps = [
    { key: "created", label: "Прийнято" },
    { key: "paid", label: "Оплачено" },
    { key: "processed", label: "Купівля" },
    { key: "shipped", label: "Відправлено" },
    { key: "delivered", label: "Отримано" },
  ];

  return (
    <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {steps.map((s) => {
          const done = stepDone(s.key, props);
          return (
            <span
              key={s.key}
              style={{
                padding: "8px 12px",
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 700,
                border: "1px solid rgba(0,0,0,.08)",
                background: done ? "rgba(20, 120, 60, .10)" : "rgba(0,0,0,.04)",
                color: done ? "rgba(20, 120, 60, .95)" : "rgba(47,42,38,.7)",
              }}
            >
              {done ? "✓ " : ""}{s.label}
            </span>
          );
        })}
      </div>

      <div
        style={{
          height: 10,
          borderRadius: 999,
          background: "rgba(0,0,0,.06)",
          overflow: "hidden",
          border: "1px solid rgba(0,0,0,.06)",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${Math.round(
              (steps.filter((s) => stepDone(s.key, props)).length / steps.length) * 100
            )}%`,
            background: "rgba(20, 120, 60, .35)",
          }}
        />
      </div>
    </div>
  );
}
