import { ApiError } from "../api/http";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Lightweight CSRF protection without extra client code:
 * - For cookie-authenticated requests, verify Origin/Referer matches same-origin.
 * - Enforced for non-safe methods on /api/* excluding auth endpoints.
 */
export function enforceSameOrigin(req: Request) {
  const method = (req.method || "GET").toUpperCase();
  if (SAFE_METHODS.has(method)) return;

  const url = new URL(req.url);
  const path = url.pathname;

  // Allow auth endpoints (they must be rate-limited + validated anyway)
  if (path.startsWith("/api/auth/") || path.startsWith("/api/admin/auth/")) return;

  // If request doesn't send cookies, CSRF isn't relevant
  const cookieHeader = req.headers.get("cookie") || "";
  if (!cookieHeader) return;

  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");

  const host = req.headers.get("host") || url.host;
  const expectedHttp = `http://${host}`;
  const expectedHttps = `https://${host}`;

  const allow = new Set<string>();
  allow.add(expectedHttp);
  allow.add(expectedHttps);
  if (process.env.APP_URL) allow.add(process.env.APP_URL.replace(/\/$/, ""));

  const source = origin || (referer ? new URL(referer).origin : null);

  if (!source) {
    if (process.env.NODE_ENV === "production") {
      throw new ApiError("csrf_blocked", 403, "Missing Origin/Referer");
    }
    return;
  }

  if (!allow.has(source)) {
    throw new ApiError("csrf_blocked", 403, "Cross-site request blocked");
  }
}
