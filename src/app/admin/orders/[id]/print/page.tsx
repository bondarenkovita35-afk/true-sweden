"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Order = {
  id: string;
  orderNo?: number;
  createdAt: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  npCity: string;
  npBranch: string;
  trackingNumber?: string | null;
  items: { id: string; url: string; qty: number; size?: string | null; color?: string | null; note?: string | null }[];
};

export default function AdminOrderPrintPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [order, setOrder] = useState<Order | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const res = await fetch(`/api/admin/orders/${id}`, { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error || "server_error");
        setOrder(data.order);
        setTimeout(() => window.print(), 250);
      } catch (e: any) {
        setErr(String(e?.message || "Помилка"));
      }
    })();
  }, [id]);

  if (err) return <div style={{ padding: 16, fontFamily: "Arial, sans-serif" }}>Помилка: {err}</div>;
  if (!order) return <div style={{ padding: 16, fontFamily: "Arial, sans-serif" }}>Завантаження…</div>;

  return (
    <div className="ts-printWrap">
      <style jsx global>{`
        /* Clean printing: A6 label by default */
        @page { size: A6; margin: 10mm; }
        @media print {
          html, body { margin: 0; padding: 0; }
          .ts-printWrap { padding: 0 !important; }
        }
        .ts-printWrap {
          padding: 12px;
          font-family: Arial, sans-serif;
          color: #1f1f1f;
        }
        .ts-printTitle {
          font-size: 18px;
          font-weight: 800;
          margin: 0;
        }
        .ts-printSub {
          margin-top: 6px;
          font-size: 12px;
          opacity: .85;
        }
        .ts-printHr { margin: 12px 0; border: none; height: 1px; background: rgba(0,0,0,.12); }
        .ts-printH { margin: 10px 0 6px; font-size: 13px; font-weight: 800; }
        .ts-printRow { font-size: 12px; margin: 2px 0; }
        .ts-printSmall { font-size: 11px; opacity: .8; }
        .ts-printUrl { word-break: break-all; }
      `}</style>

      <h1 className="ts-printTitle">True Sweden — Shipping label</h1>
      <div className="ts-printSub">
        Order #{order.orderNo ?? "—"} • {new Date(order.createdAt).toLocaleString("uk-UA")}
      </div>

      <hr className="ts-printHr" />

      <div className="ts-printH">Recipient</div>
      <div className="ts-printRow"><b>Name:</b> {order.firstName} {order.lastName}</div>
      <div className="ts-printRow"><b>Phone:</b> {order.phone}</div>
      <div className="ts-printRow"><b>Email:</b> {order.email}</div>

      <div className="ts-printH">Delivery (Nova Poshta)</div>
      <div className="ts-printRow"><b>City:</b> {order.npCity}</div>
      <div className="ts-printRow"><b>Branch / postomat:</b> {order.npBranch}</div>
      <div className="ts-printRow"><b>Tracking:</b> {order.trackingNumber || "—"}</div>

      <div className="ts-printH">Items</div>
      <ol style={{ margin: 0, paddingLeft: 18 }}>
        {order.items?.map((it) => (
          <li key={it.id} style={{ marginBottom: 8 }}>
            <div className="ts-printRow"><b>Qty:</b> {it.qty}</div>
            <div className="ts-printRow ts-printUrl"><b>URL:</b> {it.url}</div>
            {it.size ? <div className="ts-printRow"><b>Size:</b> {it.size}</div> : null}
            {it.color ? <div className="ts-printRow"><b>Color:</b> {it.color}</div> : null}
            {it.note ? <div className="ts-printRow"><b>Note:</b> {it.note}</div> : null}
          </li>
        ))}
      </ol>

      <div className="ts-printSmall" style={{ marginTop: 10 }}>
        Tip: you can print directly on sticker paper (A6/10×15).
      </div>
    </div>
  );
}
