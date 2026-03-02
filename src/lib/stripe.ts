import Stripe from "stripe";

// Stripe is only used in server routes.
// In Zero Cost phase you should use TEST keys.

let stripeSingleton: Stripe | null = null;

export function getStripe() {
  if (stripeSingleton) return stripeSingleton;

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is missing");
  }

  stripeSingleton = new Stripe(key, {
    // Keep this pinned for stability. Stripe will accept older API versions.
    apiVersion: "2024-06-20",
  });

  return stripeSingleton;
}

export function getAppUrl(req?: Request) {
  // Prefer explicit env (recommended), otherwise best-effort from request.
  const envUrl = process.env.APP_URL;
  if (envUrl) return envUrl.replace(/\/$/, "");
  if (!req) return "http://localhost:3000";
  const url = new URL(req.url);
  return `${url.protocol}//${url.host}`;
}
