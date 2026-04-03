"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

async function postTrack(type: string, key: string) {
  try {
    await fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, key }),
    });
  } catch {
    // ignore
  }
}

// Tracks page views (visits) per day + per pathname.
export default function Tracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;

    // Avoid spamming when React strict mode double-invokes effects
    const key = `tracked:${pathname}`;
    const already = sessionStorage.getItem(key);
    if (already) return;
    sessionStorage.setItem(key, "1");

    postTrack("VISIT", pathname);
  }, [pathname]);

  return null;
}
