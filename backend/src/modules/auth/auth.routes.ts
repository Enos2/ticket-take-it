// ==========================================
// FILE: backend/src/modules/auth/auth.routes.ts
// PURPOSE: Connects endpoints to controllers.
// ==========================================
import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { authLimiter } from "../../middleware/rateLimit.middleware";
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  loginTwoFactorSchema,
  enableTwoFactorSchema,
  confirmTwoFactorSchema,
  sessionsListSchema,
  revokeOthersSchema,
} from "./auth.schema";
import * as controller from "./auth.controller";
import * as security from "./security.controller";

const router = Router();

// Strict limiter: these endpoints can be brute-forced or used to spam inboxes.
router.post("/register", authLimiter, validate(registerSchema), controller.register);
router.post("/login", authLimiter, validate(loginSchema), controller.login);
router.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), controller.forgotPassword);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), controller.resetPassword);
router.post("/resend-verification", authenticate, authLimiter, controller.resendVerification);
router.post("/change-password", authenticate, authLimiter, validate(changePasswordSchema), controller.changePassword);

// Two-factor sign-in. Wrong codes are counted towards the same lockout as wrong passwords.
router.post("/login/2fa", authLimiter, validate(loginTwoFactorSchema), security.loginTwoFactor);
router.get("/2fa/status", authenticate, security.status);
router.post("/2fa/setup", authenticate, authLimiter, security.setup);
router.post("/2fa/enable", authenticate, authLimiter, validate(enableTwoFactorSchema), security.enable);
router.post("/2fa/disable", authenticate, authLimiter, validate(confirmTwoFactorSchema), security.disable);
router.post("/2fa/recovery-codes", authenticate, authLimiter, validate(confirmTwoFactorSchema), security.regenerateCodes);

// Signed-in devices
router.post("/sessions/list", authenticate, validate(sessionsListSchema), security.listSessions);
router.post("/sessions/revoke-others", authenticate, authLimiter, validate(revokeOthersSchema), security.revokeOthers);
router.delete("/sessions/:sessionId", authenticate, security.revokeSession);

// High-entropy tokens, so these only fall under the general API limiter.
router.post("/refresh", validate(refreshSchema), controller.refresh);
router.post("/logout", validate(refreshSchema), controller.logout);
router.post("/verify-email", validate(verifyEmailSchema), controller.verifyEmail);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/auth/auth.routes.ts
// ==========================================