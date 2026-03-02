import { Suspense } from "react";
import ResetPasswordClient from "./ResetPasswordClient";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="ts-page ts-stores">
          <div className="ts-shell">
            <div className="ts-card ts-section">Loading…</div>
          </div>
        </div>
      }
    >
      <ResetPasswordClient />
    </Suspense>
  );
}
