/*
  True Sweden — demo seed (zero-cost)
  Creates:
   - demo admin
   - demo customer
   - a few demo orders + events
  Safe to run multiple times (idempotent).

  Usage:
    npm run seed
*/

const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

function loadDotEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, "utf8");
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

function randInt(min, max) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

(async () => {
  loadDotEnv();

  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL is missing. Check your .env file.");
    process.exit(1);
  }

  const prisma = new PrismaClient();

  const adminEmail = process.env.DEMO_ADMIN_EMAIL || "admin@truesweden.com";
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD || "Admin123456";

  const userEmail = process.env.DEMO_USER_EMAIL || "demo@truesweden.com";
  const userPassword = process.env.DEMO_USER_PASSWORD || "Demo123456";

  console.log("\n🌱 Seeding demo data…\n");

  const adminHash = await bcrypt.hash(adminPassword, 10);
  const userHash = await bcrypt.hash(userPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: "ADMIN",
      password: adminHash,
      firstName: "True",
      lastName: "Sweden Admin",
      emailVerifiedAt: new Date(),
      isBlocked: false,
    },
    create: {
      email: adminEmail,
      password: adminHash,
      role: "ADMIN",
      firstName: "True",
      lastName: "Sweden Admin",
      emailVerifiedAt: new Date(),
      isBlocked: false,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: userEmail },
    update: {
      password: userHash,
      role: "USER",
      firstName: "Demo",
      lastName: "Customer",
      emailVerifiedAt: new Date(),
      isBlocked: false,
    },
    create: {
      email: userEmail,
      password: userHash,
      role: "USER",
      firstName: "Demo",
      lastName: "Customer",
      emailVerifiedAt: new Date(),
      isBlocked: false,
    },
  });

  // If user already has orders — don't spam more.
  const existingOrders = await prisma.order.count({ where: { userId: user.id } });

  if (existingOrders === 0) {
    console.log("📦 Creating demo orders…");

    const demoOrders = [
      { status: "PROCESSING", paymentStatus: "UNPAID" },
      { status: "PAID", paymentStatus: "PAID" },
      { status: "SHIPPED", paymentStatus: "PAID" },
    ];

    for (let i = 0; i < demoOrders.length; i++) {
      const totals = {
        goodsSek: randInt(500, 2200),
        weightKg: Number((Math.random() * 3 + 0.5).toFixed(2)),
        serviceFeeSek: randInt(80, 250),
        shippingSek: randInt(70, 250),
        dutyRate: 0.1,
        sekToUsd: 0.095,
        sekToUah: 4.1,
      };
      totals.dutySek = Math.round(totals.goodsSek * totals.dutyRate);
      totals.totalSek = totals.goodsSek + totals.serviceFeeSek + totals.shippingSek + totals.dutySek;
      totals.totalUsd = Number((totals.totalSek * totals.sekToUsd).toFixed(2));
      totals.totalUah = Number((totals.totalSek * totals.sekToUah).toFixed(0));

      const order = await prisma.order.create({
        data: {
          userId: user.id,
          status: demoOrders[i].status,
          paymentStatus: demoOrders[i].paymentStatus,

          firstName: "Demo",
          lastName: "Customer",
          email: user.email,
          phone: "+46 70 000 00 00",
          npCity: "Kyiv",
          npBranch: "Nova Poshta #12",
          comment: i === 0 ? "Demo order" : null,
          links: "https://www.zara.com/\nhttps://www2.hm.com/",

          goodsSek: totals.goodsSek,
          weightKg: totals.weightKg,
          serviceFeeSek: totals.serviceFeeSek,
          shippingSek: totals.shippingSek,
          dutySek: totals.dutySek,
          dutyRate: totals.dutyRate,
          sekToUsd: totals.sekToUsd,
          totalSek: totals.totalSek,
          totalUsd: totals.totalUsd,
          totalAmount: totals.totalSek,
          sekToUah: totals.sekToUah,
          totalUah: totals.totalUah,

          trackingNumber: demoOrders[i].status === "SHIPPED" ? `NP${randInt(100000, 999999)}` : null,
          shippedAt: demoOrders[i].status === "SHIPPED" ? new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) : null,

          items: {
            create: [
              {
                url: "https://www.zara.com",
                qty: 1,
                unitPriceSek: totals.goodsSek,
                unitWeightKg: totals.weightKg,
                size: "M",
                color: "Black",
                note: null,
              },
            ],
          },

          events: {
            create: [
              {
                type: "SYSTEM",
                message: "Order created",
                actorId: user.id,
                actorEmail: user.email,
              },
              {
                type: "SYSTEM",
                message: `Status: ${demoOrders[i].status}`,
                actorId: admin.id,
                actorEmail: admin.email,
              },
            ],
          },
        },
      });

      // Optional: add an admin note for realism
      await prisma.order.update({ where: { id: order.id }, data: { adminNote: "Demo seeded order" } });
    }
  } else {
    console.log(`📦 Orders already exist for demo user (${existingOrders}) — skipping order creation.`);
  }

  // Seed visits for KPI chart
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    await prisma.visitDay.upsert({
      where: { date: d },
      update: {},
      create: { date: d, count: randInt(10, 60) },
    });
  }

  console.log("\n✅ Seed complete. Demo accounts:\n");
  console.log(`Admin:  ${adminEmail} / ${adminPassword}`);
  console.log(`User:   ${userEmail} / ${userPassword}`);
  console.log("\nNext: npm run dev\n");

  await prisma.$disconnect();
})().catch(async (e) => {
  console.error("❌ Seed failed:", e);
  process.exit(1);
});
