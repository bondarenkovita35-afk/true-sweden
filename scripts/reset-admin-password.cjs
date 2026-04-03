const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

(async () => {
  const email = "admin@truesweden.com";
  const newPassword = "Admin123456"; // можешь поменять на свой

  const hash = await bcrypt.hash(newPassword, 10);

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.log("❌ Admin user not found:", email);
    process.exit(1);
  }

  await prisma.user.update({
    where: { email },
    data: { password: hash, role: "ADMIN", isBlocked: false, emailVerifiedAt: new Date() },
  });

  console.log("✅ Admin password reset");
  console.log("Email:", email);
  console.log("Password:", newPassword);

  process.exit(0);
})().catch((e) => {
  console.error("❌ Error:", e);
  process.exit(1);
});
