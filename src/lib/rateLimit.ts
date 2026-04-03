import type { NextRequest } from "next/server";

type Entry = { count: number; resetAt: number };

// NOTE: In serverless this is best-effort (memory resets between cold starts).
// Still useful for free tier and basic abuse protection.
const store: Map<string, Entry> = (globalThis as any).__TS_RATE_LIMIT__ ?? new Map();
(globalThis as any).__TS_RATE_LIMIT__ = store;

export function getClientIp(req: Request | NextRequest): string {
  // NextRequest has ip sometimes, but we keep it generic.
  const h = (req as any).headers;
  const xf = h?.get?.("x-forwarded-for") || "";
  const realIp = h?.get?.("x-real-ip") || "";
  const ip = (xf.split(",")[0] || realIp || "").trim();
  return ip || "unknown";
}

export function rateLimit(opts: {
  key: string; // e.g. `login:${ip}`
  limit: number;
  windowMs: number;
}): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const e = store.get(opts.key);

  if (!e || now > e.resetAt) {
    store.set(opts.key, { count: 1, resetAt: now + opts.windowMs });
    return { ok: true, retryAfterSec: 0 };
  }

  e.count += 1;
  store.set(opts.key, e);

  const ok = e.count <= opts.limit;
  const retryAfterSec = ok ? 0 : Math.ceil((e.resetAt - now) / 1000);
  return { ok, retryAfterSec };
}
