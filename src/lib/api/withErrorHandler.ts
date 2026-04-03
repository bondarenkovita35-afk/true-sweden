import { ZodError } from "zod";
import { ApiError, fail } from "./http";
import { enforceSameOrigin } from "../security/csrf";
import { withRequestMeta } from "../logger";

/**
 * Wrap route handlers to ensure:
 * - unified error responses
 * - no stack traces leaked
 * - best-effort structured logging (free)
 * - requestId propagation
 */
export function withErrorHandler<T extends (...args: any[]) => Promise<Response> | Response>(handler: T): T {
  return (async (...args: any[]) => {
    const req = args.find(
      (a) => a && typeof a === "object" && typeof (a as any).method === "string" && typeof (a as any).url === "string"
    ) as Request | undefined;

    const requestId = req?.headers.get("x-request-id") || req?.headers.get("X-Request-Id") || undefined;
    const meta = {
      requestId,
      path: req ? new URL(req.url).pathname : undefined,
      method: (req as any)?.method,
    };
    const log = withRequestMeta(meta);

    try {
      if (req) {
        const pathname = new URL(req.url).pathname;
        // Stripe (and other server-to-server webhooks) are cross-site by nature.
        // We exempt webhook endpoints from same-origin checks.
        const isWebhook = pathname.startsWith("/api/stripe/webhook");
        if (!isWebhook) enforceSameOrigin(req);
      }

      const out = await handler(...args);
      if (requestId && (out as any)?.headers?.set) {
        try {
          (out as any).headers.set("X-Request-Id", requestId);
        } catch {}
      }
      return out;
    } catch (err: any) {
      if (err instanceof ZodError) {
        return fail("invalid_payload", 400, "Invalid request payload", { issues: err.issues, requestId });
      }
      if (err instanceof ApiError) {
        return fail(err.code, err.status, err.message, { ...(err.details || {}), requestId });
      }

      const status = typeof err?.status === "number" ? err.status : 500;
      const code = status === 401 ? "unauthorized" : status === 403 ? "forbidden" : "server_error";

      log.error("api_error", { code, status, message: err?.message });

      return fail(code, status, status === 500 ? "Unexpected server error" : err?.message, { requestId });
    }
  }) as T;
}
