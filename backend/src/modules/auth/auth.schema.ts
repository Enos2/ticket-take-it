// ==========================================
// FILE: backend/src/modules/auth/auth.schema.ts
// PURPOSE: Defines strict rules for registration, login and password flows.
// ==========================================
import { z } from "zod";

// bcrypt silently ignores everything after 72 bytes.
const MAX_PASSWORD_BYTES = 72;

const email = z.string().trim().toLowerCase().email().max(254);

const strongPassword = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[0-9]/, "Password must contain a number")
  .refine((p) => Buffer.byteLength(p, "utf8") <= MAX_PASSWORD_BYTES, {
    message: `Password must be at most ${MAX_PASSWORD_BYTES} bytes`,
  });

const emailToken = z.string().trim().min(20).max(128);

export const registerSchema = z.object({
  email,
  password: strongPassword,
  fullName: z.string().trim().min(2).max(120),
  acceptedTerms: z.boolean().optional(),
  phone: z
    .string()
    .trim()
    .min(6)
    .max(20)
    .regex(/^\+?[0-9\s-]+$/, "Phone may only contain digits, spaces, dashes and a leading +")
    .optional(),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10).max(256),
});

export const verifyEmailSchema = z.object({ token: emailToken });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: emailToken,
  password: strongPassword,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: strongPassword,
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: "New password must be different from the current one",
    path: ["newPassword"],
  });

// ---- two-factor and sessions ----

const sixDigits = z.string().trim().regex(/^\d{6}$/, "Enter the 6 digit code from your app");
const recoveryCode = z.string().trim().min(8).max(20);

// A code from the app, or a recovery code. Exactly one.
const secondFactorFields = { code: sixDigits.optional(), recoveryCode: recoveryCode.optional() };
const exactlyOneFactor = (d: { code?: string; recoveryCode?: string }) => (d.code !== undefined) !== (d.recoveryCode !== undefined);
const factorMessage = { message: "Send either a code from your app or a recovery code" };

export const loginTwoFactorSchema = z
  .object({ challengeToken: z.string().min(20).max(1000), ...secondFactorFields })
  .refine(exactlyOneFactor, factorMessage);

export const enableTwoFactorSchema = z.object({ code: sixDigits });

export const confirmTwoFactorSchema = z
  .object({ password: z.string().min(1).max(128), ...secondFactorFields })
  .refine(exactlyOneFactor, factorMessage);

export const sessionsListSchema = z.object({ refreshToken: z.string().min(10).max(256).optional() });
export const revokeOthersSchema = z.object({ refreshToken: z.string().min(10).max(256) });
export const sessionParamSchema = z.object({ sessionId: z.string().min(1).max(64) });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type LoginTwoFactorInput = z.infer<typeof loginTwoFactorSchema>;
// ==========================================
// END OF FILE: backend/src/modules/auth/auth.schema.ts
// ==========================================