import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).optional(),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 chars"),
  ADMIN_SESSION_MAX_HOURS: z.string().optional(),
});

let cached: z.infer<typeof EnvSchema> | null = null;

export function env() {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    // eslint-disable-next-line no-console
    console.error("[ENV_INVALID]", parsed.error.flatten().fieldErrors);
    throw new Error("env_invalid");
  }
  cached = parsed.data;
  return cached;
}

export function adminSessionMaxMs() {
  const v = env().ADMIN_SESSION_MAX_HOURS;
  const hours = v ? Number(v) : 12;
  const safeHours = Number.isFinite(hours) && hours > 0 ? hours : 12;
  return safeHours * 60 * 60 * 1000;
}
