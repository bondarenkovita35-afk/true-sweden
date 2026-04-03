import crypto from "crypto";

/**
 * Creates a random token (to be sent to the user) and its SHA-256 hash (to be stored in DB),
 * plus an expiry timestamp (default: 24h).
 */
export function makeToken(ttlHours = 24): { token: string; tokenHash: string; expiresAt: Date } {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);
  return { token, tokenHash, expiresAt };
}

/**
 * Verifies a raw token against a stored SHA-256 hash.
 */
export function verifyToken(token: string, tokenHash: string): boolean {
  const computed = crypto.createHash("sha256").update(String(token || "")).digest("hex");
  // Use timingSafeEqual to reduce timing side-channels.
  try {
    const a = Buffer.from(computed, "utf8") as unknown as Uint8Array;
    const b = Buffer.from(String(tokenHash || ""), "utf8") as unknown as Uint8Array;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

// Explicit return types help strict TS configs (used in CI / test builds).
export type TokenBundle = { token: string; tokenHash: string; expiresAt: Date };

// Re-export typed variants (keep original names for compatibility).
export function makeTokenTyped(ttlHours = 24): TokenBundle {
  return makeToken(ttlHours) as TokenBundle;
}

export function verifyTokenTyped(token: string, tokenHash: string): boolean {
  return Boolean(verifyToken(token, tokenHash));
}
