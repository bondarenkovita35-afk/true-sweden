console.log("SCRIPT STARTED ✅");

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const email = "admin@truesweden.com";
  const password = "Admin123456"; // можешь поменять

  const passwordHash = await bcrypt.hash(password, 10);

  const existing = await prisma.user.findUnique({ where: { email } });

  const data = {
    password: passwordHash,
    role: "ADMIN",
    isBlocked: false,
    emailVerifiedAt: new Date(), // ✅ важно для 403
    sessionVersion: 0,           // ✅ если в проекте есть проверка версии
  };

  if (existing) {
    await prisma.user.update({
      where: { email },
      data,
    });
    console.log("ℹ️ Админ уже существовал — обновлён (роль/пароль/verified).");
  } else {
    await prisma.user.create({
      data: {
        email,
        ...data,
        firstName: "True",
        lastName: "Admin",
      },
    });
    console.log("✅ Админ создан (роль/пароль/verified).");
  }

  console.log("Email:", email);
  console.log("Password:", password);
}

main()
  .catch((e) => {
    console.error("❌ Error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());