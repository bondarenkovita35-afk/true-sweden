import { NextResponse } from "next/server";

export type ApiResponse<T> = {
  success: boolean;
  data: T | null;
  error: any;
} & Record<string, any>;

export class ApiError extends Error {
  status: number;
  code: string;
  details?: any;
  constructor(code: string, status = 400, message?: string, details?: any) {
    super(message || code);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/**
 * Backward-compatible response helper:
 * - always includes { success, data, error:null }
 * - if data is a plain object, also spreads it to top-level (so old frontend code still works)
 */
export function ok<T>(data: T, init?: ResponseInit) {
  const spread = data && typeof data === "object" && !Array.isArray(data) ? (data as any) : {};
  const body: ApiResponse<T> = { success: true, data, error: null, ...spread };
  return NextResponse.json(body, init);
}

/**
 * Backward-compatible error helper:
 * - includes `error` as STRING (legacy)
 * - includes `errorObject` with details (new)
 */
export function fail(code: string, status = 400, message?: string, details?: any, init?: ResponseInit) {
  const body: ApiResponse<null> = {
    success: false,
    data: null,
    error: code, // legacy
    errorObject: { code, message, details },
  };

  return NextResponse.json(body, { status, ...init });
}
