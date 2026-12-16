// ==========================================
// FILE: backend/prisma/reset-2fa.ts
// PURPOSE: Break-glass for an admin who lost both their phone and their recovery codes: turns two-factor off for one account and signs it out everywhere.
// ==========================================
// Run it with database access, so only someone who already controls the server can use it:
//   RESET_2FA_EMAIL=admin@example.com npm run admin:reset-2fa
// The admin then signs in with their password, and (while REQUIRE_ADMIN_2FA is on) sets two-factor up again before using the admin area.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.RESET_2FA_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error("Set RESET_2FA_EMAIL to the account to reset.");

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true, twoFactorEnabled: true } });
  if (!user) throw new Error(`No account with the email ${email}.`);
  if (!user.twoFactorEnabled) {
    console.log(`${email} does not have two-factor turned on. Nothing to do.`);
    return;
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { twoFactorEnabled: false, twoFactorSecret: null, twoFactorLastStep: null, failedLoginCount: 0, lastFailedLoginAt: null, lockedUntil: null },
    }),
    prisma.recoveryCode.deleteMany({ where: { userId: user.id } }),
    // Anyone who got in with the old setup is signed out too.
    prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);

  console.log(`Two-factor turned off for ${email} and every session signed out.`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
// ==========================================
// END OF FILE: backend/prisma/reset-2fa.ts
// ==========================================