"use client";

import { useState } from "react";
import Button from "@/components/ui/button";

export function PaymentClaimButton({ orderId }: { orderId: string }) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onClick() {
    setLoading(true);

    try {
      const res = await fetch("/api/payments/manual/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      if (!res.ok) throw new Error("Failed");

      setDone(true);
    } catch {
      alert("Не удалось отправить подтверждение. Попробуй ещё раз.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={onClick} disabled={loading || done}>
      {done ? "Отправлено ✅" : loading ? "Отправляю…" : "Я оплатил(а)"}
    </Button>
  );
}