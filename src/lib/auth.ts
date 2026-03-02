import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

export type AuthPayload = {
  userId: string;
  sessionToken?: string | null;
  sessionVersion?: number;
};

export const USER_COOKIE = "user_token";
export const ADMIN_COOKIE = "admin_token";

/**
 * Verify JWT and return payload or null.
 */
export function decodePayload(token: string | null | undefined): AuthPayload | null {
  if (!token) return null;
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  try {
    const decoded = jwt.verify(token, secret) as AuthPayload;
    if (!decoded?.userId) return null;
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Convenience: decode JWT and return userId or null.
 */
export function decodeUserId(token: string | null | undefined): string | null {
  return decodePayload(token)?.userId || null;
}

/**
 * Read user JWT from HttpOnly cookie and return payload.
 */
export function getUserPayloadFromCookie(): AuthPayload | null {
  const token = cookies().get(USER_COOKIE)?.value;
  return decodePayload(token);
}

/**
 * Read admin JWT from HttpOnly cookie and return payload.
 */
export function getAdminPayloadFromCookie(): AuthPayload | null {
  const token = cookies().get(ADMIN_COOKIE)?.value;
  return decodePayload(token);
}

export function getUserIdFromCookie(): string | null {
  return getUserPayloadFromCookie()?.userId || null;
}

export function getAdminIdFromCookie(): string | null {
  return getAdminPayloadFromCookie()?.userId || null;
}

export function requireUserId(): string {
  const userId = getUserIdFromCookie();
  if (!userId) {
    const err = new Error("unauthorized");
    // @ts-ignore
    err.status = 401;
    throw err;
  }
  return userId;
}

export function requireAdminId(): string {
  const userId = getAdminIdFromCookie();
  if (!userId) {
    const err = new Error("unauthorized");
    // @ts-ignore
    err.status = 401;
    throw err;
  }
  return userId;
}

export function signToken(payload: AuthPayload): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("jwt_secret_missing");
  return jwt.sign(payload, secret, { expiresIn: "7d" });
}
