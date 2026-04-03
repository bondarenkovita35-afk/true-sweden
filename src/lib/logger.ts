export type LogLevel = "debug" | "info" | "warn" | "error";

function nowIso() {
  return new Date().toISOString();
}

export function log(level: LogLevel, message: string, meta?: Record<string, any>) {
  const payload = { ts: nowIso(), level, message, ...(meta ? { meta } : {}) };
  // eslint-disable-next-line no-console
  (level === "error" ? console.error : level === "warn" ? console.warn : console.log)(JSON.stringify(payload));
}

export function withRequestMeta(meta: Record<string, any>) {
  return {
    debug: (message: string, extra?: Record<string, any>) => log("debug", message, { ...meta, ...(extra || {}) }),
    info: (message: string, extra?: Record<string, any>) => log("info", message, { ...meta, ...(extra || {}) }),
    warn: (message: string, extra?: Record<string, any>) => log("warn", message, { ...meta, ...(extra || {}) }),
    error: (message: string, extra?: Record<string, any>) => log("error", message, { ...meta, ...(extra || {}) }),
  };
}
