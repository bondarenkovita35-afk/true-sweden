"use client";

import { useEffect, useMemo, useState } from "react";
import { calcCustoms, calcService, calcShipping } from "../../lib/calc";
import { sekToUsd } from "../../lib/currency";
import { formatSek } from "../../lib/format";
import { loadOrder, saveOrder } from "../../lib/orderStorage";

type Props = {
  totalSek?: number;
  totalKg?: number;
};

export default function Calculator({ totalSek = 0, totalKg = 0 }: Props) {
  const [goodsSek, setGoodsSek] = useState<number>(1000);
  const [weightKg, setWeightKg] = useState<number>(1);

  const [customsRate, setCustomsRate] = useState<number>(0.10);
  const [usdRate, setUsdRate] = useState<number>(0.095);

  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const st = loadOrder();
    setCustomsRate(typeof st.dutyRate === "number" ? st.dutyRate : 0.1);
    setUsdRate(typeof st.sekToUsdRate === "number" ? st.sekToUsdRate : 0.095);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveOrder({ dutyRate: customsRate, sekToUsdRate: usdRate });
  }, [customsRate, usdRate, hydrated]);

  // автоподстановка из корзины
  useEffect(() => {
    if (totalSek > 0) setGoodsSek(totalSek);
    if (totalKg > 0) setWeightKg(totalKg);
  }, [totalSek, totalKg]);

  const out = useMemo(() => {
    const service = calcService(goodsSek);
    const ship = calcShipping(weightKg);
    const customs = calcCustoms(goodsSek, customsRate);

    const total = goodsSek + service + ship + customs;
    const usd = sekToUsd(total, usdRate);

    return { service, ship, customs, total, usd };
  }, [goodsSek, weightKg, customsRate, usdRate]);

  const inputStyle = {
    width: "100%",
    padding: 12,
    borderRadius: 14,
    border: "1px solid rgba(47,42,38,.14)",
    background: "rgba(245,236,226,.40)",
  } as const;

  return (
    <div>
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <label>
          <div style={{ fontSize: 12, color: "rgba(47,42,38,.72)" }}>Вартість товарів (SEK)</div>
          <input value={goodsSek} onChange={(e) => setGoodsSek(Number(e.target.value || 0))} type="number" min={0} style={inputStyle} />
        </label>

        <label>
          <div style={{ fontSize: 12, color: "rgba(47,42,38,.72)" }}>Вага (кг)</div>
          <input value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value || 0))} type="number" min={0} step="0.1" style={inputStyle} />
        </label>

        <label>
          <div style={{ fontSize: 12, color: "rgba(47,42,38,.72)" }}>Мито (частка)</div>
          <input value={customsRate} onChange={(e) => setCustomsRate(Number(e.target.value || 0))} type="number" step="0.01" min={0} style={inputStyle} />
        </label>

        <label>
          <div style={{ fontSize: 12, color: "rgba(47,42,38,.72)" }}>Курс SEK→USD (приблизно)</div>
          <input value={usdRate} onChange={(e) => setUsdRate(Number(e.target.value || 0))} type="number" step="0.001" min={0} style={inputStyle} />
        </label>
      </div>

      <div className="ts-divider" />

      <div style={{ display: "grid", gap: 10 }}>
        <div>Сервіс: <strong>{formatSek(out.service)}</strong></div>
        <div>Доставка: <strong>{formatSek(out.ship)}</strong></div>
        <div>Мито: <strong>{formatSek(out.customs)}</strong></div>
        <div style={{ marginTop: 6 }}>
          Разом: <strong>{formatSek(out.total)}</strong>{" "}
          <span style={{ color: "rgba(47,42,38,.62)" }}>(≈ {out.usd} USD)</span>
        </div>
      </div>

      <div style={{ marginTop: 12, fontSize: 12, color: "rgba(47,42,38,.62)", lineHeight: 1.6 }}>
        До 1500 kr мито не застосовується. Доставка: 200 kr до 10 кг, після 10 кг — 20 kr за кожен кг.
      </div>
    </div>
  );
}
