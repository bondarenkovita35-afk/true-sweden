import { Suspense } from "react";
import PaymentClient from "./PaymentClient";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="ts-page">
          <div className="ts-shell">
            <div className="ts-card ts-section">Loading…</div>
          </div>
        </div>
      }
    >
      <PaymentClient />
    </Suspense>
  );
}
