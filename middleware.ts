import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const USER_COOKIE = "user_token";
const ADMIN_COOKIE = "admin_token";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // --- USER protected area (/account) ---
  if (pathname.startsWith("/account")) {
    const token = req.cookies.get(USER_COOKIE)?.value;
    if (!token) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }

  // --- ADMIN protected area (/admin and /api/admin) ---
  // Allow /admin-login without admin session
  const isAdminArea = pathname.startsWith("/admin");
  const isAdminApi = pathname.startsWith("/api/admin");
  const isAdminLogin = pathname.startsWith("/admin-login");

  if ((isAdminArea || isAdminApi) && !isAdminLogin) {
    const adminToken = req.cookies.get(ADMIN_COOKIE)?.value;

    // Admin API: return 401 JSON (no redirects)
    if (isAdminApi && !adminToken) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    // Admin pages: redirect to /admin-login
    if (isAdminArea && !adminToken) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin-login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }

  const res = NextResponse.next();

  // Request id (debug + log correlation)
  try {
    const rid = globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    res.headers.set("X-Request-Id", rid);
  } catch {}

  // Security headers
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.headers.set("X-DNS-Prefetch-Control", "off");
  res.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  res.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  res.headers.set("Cross-Origin-Resource-Policy", "same-origin");

  // CSP: safe default for Next.js (keeps inline styles/scripts allowed for now)
  res.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data: https:; font-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self' https:;"
  );

  if (process.env.NODE_ENV === "production") {
    res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  }

  return res;
}

export const config = {
  matcher: ["/account/:path*", "/admin/:path*", "/api/:path*"],
};
