// ==========================================
// FILE: backend/src/modules/auth/twoFactor.service.ts
// PURPOSE: Two-factor sign-in with an authenticator app: set up, turn on, turn off, recovery codes, and checking a code.
// ==========================================
import QRCode from "qrcode";
import { prisma } from "../../config/database";
import { ApiError } from "../../utils/ApiError";
import { background } from "../../utils/background";
import { sendEmail } from "../../utils/email";
import { verifyPassword } from "../../utils/password";
import { decryptSecret, encryptSecret } from "../../utils/secretBox";
import { twoFactorChangedEmail } from "../../utils/securityTemplates";
import { generateSecret, otpauthUrl, verifyTotp } from "../../utils/totp";
import { RECOVERY_CODE_COUNT, hashRecoveryCode, newRecoveryCode } from "./security.rules";

const ISSUER = "Ticket Take It";

export interface SecondFactorInput {
  code?: string; // six digits from the app
  recoveryCode?: string; // one of the saved codes
}

interface TwoFactorUser {
  id: string;
  twoFactorSecret: string | null;
  twoFactorLastStep: number | null;
}

// Checks a code from the app or a recovery code. A recovery code works once, and so does an app code.
export async function verifySecondFactor(user: TwoFactorUser, input: SecondFactorInput, now = new Date()): Promise<boolean> {
  if (input.code && user.twoFactorSecret) {
    const step = verifyTotp(decryptSecret(user.twoFactorSecret), input.code, now, user.twoFactorLastStep);
    if (step === null) return false;

    // Guarded write: if the same code is sent twice at once, only one request gets to use it.
    const used = await prisma.user.updateMany({
      where: { id: user.id, OR: [{ twoFactorLastStep: null }, { twoFactorLastStep: { lt: step } }] },
      data: { twoFactorLastStep: step },
    });
    return used.count === 1;
  }

  if (input.recoveryCode) {
    const used = await prisma.recoveryCode.updateMany({
      where: { userId: user.id, codeHash: hashRecoveryCode(input.recoveryCode), usedAt: null },
      data: { usedAt: now },
    });
    return used.count === 1;
  }

  return false;
}

async function freshRecoveryCodes(userId: string): Promise<string[]> {
  const codes = Array.from({ length: RECOVERY_CODE_COUNT }, () => newRecoveryCode());
  await prisma.$transaction([
    prisma.recoveryCode.deleteMany({ where: { userId } }),
    prisma.recoveryCode.createMany({ data: codes.map((c) => ({ userId, codeHash: hashRecoveryCode(c) })) }),
  ]);
  return codes;
}

async function activeUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) throw ApiError.unauthorized("Account not found or disabled");
  return user;
}

// Needed before turning two-factor off or making new recovery codes: the password and a current code.
async function confirmIdentity(userId: string, password: string, input: SecondFactorInput) {
  const user = await activeUser(userId);
  if (!user.twoFactorEnabled) throw ApiError.badRequest("Two-factor sign-in is not turned on");

  // 400, not 401: a wrong password here must not look like an expired session to the frontend.
  if (!(await verifyPassword(password, user.passwordHash))) throw ApiError.badRequest("Password is incorrect");
  if (!(await verifySecondFactor(user, input))) throw ApiError.badRequest("That code is not right, or was already used");
  return user;
}

export async function status(userId: string) {
  const user = await activeUser(userId);
  const left = user.twoFactorEnabled ? await prisma.recoveryCode.count({ where: { userId, usedAt: null } }) : 0;
  return { enabled: user.twoFactorEnabled, recoveryCodesLeft: left };
}

// Step 1: make a secret and show it as a QR code. Nothing is switched on until a code from the app is confirmed.
export async function startSetup(userId: string) {
  const user = await activeUser(userId);
  if (user.twoFactorEnabled) throw ApiError.conflict("Two-factor sign-in is already turned on");

  const secret = generateSecret();
  await prisma.user.update({ where: { id: userId }, data: { twoFactorSecret: encryptSecret(secret), twoFactorLastStep: null } });

  const url = otpauthUrl(secret, user.email, ISSUER);
  return { secret, otpauthUrl: url, qrDataUrl: await QRCode.toDataURL(url, { margin: 1, width: 240 }) };
}

// Step 2: the person types a code from the app, which proves it is set up. Returns the recovery codes. They are shown once.
export async function confirmSetup(userId: string, code: string) {
  const user = await activeUser(userId);
  if (user.twoFactorEnabled) throw ApiError.conflict("Two-factor sign-in is already turned on");
  if (!user.twoFactorSecret) throw ApiError.badRequest("Start the setup first");

  const step = verifyTotp(decryptSecret(user.twoFactorSecret), code, new Date(), null);
  if (step === null) throw ApiError.badRequest("That code is not right. Check the time on your phone and try again");

  await prisma.user.update({ where: { id: userId }, data: { twoFactorEnabled: true, twoFactorLastStep: step } });
  const recoveryCodes = await freshRecoveryCodes(userId);

  background(sendEmail({ to: user.email, ...twoFactorChangedEmail(user.fullName, true) }), "two-factor on notice");
  return { recoveryCodes };
}

export async function disable(userId: string, password: string, input: SecondFactorInput) {
  const user = await confirmIdentity(userId, password, input);

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { twoFactorEnabled: false, twoFactorSecret: null, twoFactorLastStep: null } }),
    prisma.recoveryCode.deleteMany({ where: { userId } }),
  ]);
  background(sendEmail({ to: user.email, ...twoFactorChangedEmail(user.fullName, false) }), "two-factor off notice");
}

export async function regenerateRecoveryCodes(userId: string, password: string, input: SecondFactorInput) {
  await confirmIdentity(userId, password, input);
  return { recoveryCodes: await freshRecoveryCodes(userId) };
}
// ==========================================
// END OF FILE: backend/src/modules/auth/twoFactor.service.ts
// ==========================================