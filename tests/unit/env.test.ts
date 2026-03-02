import test from "node:test";
import assert from "node:assert/strict";

function freshEnvModule() {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const path = require.resolve("../../src/lib/env");
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  delete require.cache[path];
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require("../../src/lib/env");
}

test("env: adminSessionMaxMs defaults to 12h", async () => {
  (process.env as any).NODE_ENV = "test";
  process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
  process.env.JWT_SECRET = "test_jwt_secret_1234567890";
  delete process.env.ADMIN_SESSION_MAX_HOURS;

  const mod = freshEnvModule();
  const ms = mod.adminSessionMaxMs();
  assert.equal(ms, 12 * 60 * 60 * 1000);
});

test("env: adminSessionMaxMs respects ADMIN_SESSION_MAX_HOURS", async () => {
  (process.env as any).NODE_ENV = "test";
  process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
  process.env.JWT_SECRET = "test_jwt_secret_1234567890";
  process.env.ADMIN_SESSION_MAX_HOURS = "1";

  const mod = freshEnvModule();
  const ms = mod.adminSessionMaxMs();
  assert.equal(ms, 60 * 60 * 1000);
});
