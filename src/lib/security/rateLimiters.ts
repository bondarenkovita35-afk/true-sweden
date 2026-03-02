import type { NextRequest } from "next/server";
import { ApiError } from "../api/http";
import { getClientIp, rateLimit } from "../rateLimit";

export function limitAuth(req: Request | NextRequest, action: "login" | "register" | "forgot" | "reset" | "admin_login") {
  const ip = getClientIp(req);
  const key = `${action}:${ip}`;

  // Conservative defaults (free tier safe)
  const conf =
    action === "register"
      ? { limit: 10, windowMs: 10 * 60 * 1000 }
      : action === "forgot" || action === "reset"
        ? { limit: 8, windowMs: 10 * 60 * 1000 }
        : action === "admin_login"
          ? { limit: 10, windowMs: 10 * 60 * 1000 }
          : { limit: 12, windowMs: 10 * 60 * 1000 };

  const rl = rateLimit({ key, limit: conf.limit, windowMs: conf.windowMs });
  if (!rl.ok) {
    throw new ApiError("rate_limited", 429, `Too many requests. Try again in ${rl.retryAfterSec}s`, {
      retryAfterSec: rl.retryAfterSec,
    });
  }
}
