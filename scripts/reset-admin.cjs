/*
  Reset/create demo admin (local/dev).

  Usage:
    node scripts/reset-admin.cjs

  It will use:
    DEMO_ADMIN_EMAIL
    DEMO_ADMIN_PASSWORD

  Defaults:
    admin@truesweden.com / Admin123456
*/

const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

function loadDotEnv() {
  const envPath = path.join(process.cwd(), ".env");
  const envLocalPath = path.join(process.cwd(), ".env.local");
  const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "");
  const raw = `${read(envPath)}\n${read(envLocalPath)}`;
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

(async () => {
  console.log("SCRIPT STARTED ✅");
  loadDotEnv();

  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL is missing. Check your .env / .env.local file.");
    process.exit(1);
  }

  const prisma = new PrismaClient();

  const email = process.env.DEMO_ADMIN_EMAIL || "admin@truesweden.com";
  const password = process.env.DEMO_ADMIN_PASSWORD || "Admin123456";
  const passwordHash = await bcrypt.hash(password, 10);

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    await prisma.user.update({
      where: { email },
      data: { password: passwordHash, role: "ADMIN", isBlocked: false, emailVerifiedAt: new Date() },
    });
    console.log("ℹ️ Admin existed — password/role updated.");
  } else {
    await prisma.user.create({
      data: {
        email,
        password: passwordHash,
        role: "ADMIN",
        firstName: "True",
        lastName: "Admin",
        emailVerifiedAt: new Date(),
        isBlocked: false,
      },
    });
    console.log("✅ Admin created.");
  }

  console.log("Email:", email);
  console.log("Password:", password);

  await prisma.$disconnect();
})().catch(async (e) => {
  console.error("❌ Error:", e);
  process.exit(1);
});
