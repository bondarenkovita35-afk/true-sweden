"use client";

export async function trackClick(key: string) {
  try {
    await fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "CLICK", key }),
    });
  } catch {
    // ignore
  }
}
