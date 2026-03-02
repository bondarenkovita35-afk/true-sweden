"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Minimal self-hosted visitor counter (no external services, no cookies).
 * Counts at most 1 visit per browser per day.
 */
export default function VisitTracker() {
  const path = usePathname() || "/";

  useEffect(() => {
    try {
      const key = `ts_visit_${new Date().toISOString().slice(0, 10)}`;
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");

      // Store in MetricEventDay too (VISIT + pathname)
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "VISIT", key: path }),
        keepalive: true,
      }).catch(() => null);
    } catch {
      // ignore
    }
  }, [path]);

  return null;
}
