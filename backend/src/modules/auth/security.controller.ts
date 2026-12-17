// ==========================================
// FILE: backend/src/modules/auth/security.controller.ts
// PURPOSE: API handlers for two-factor sign-in and the list of signed-in devices.
// ==========================================
import { Request, Response, NextFunction } from "express";
import * as authService from "./auth.service";
import * as sessions from "./sessions.service";
import * as twoFactor from "./twoFactor.service";
import { sessionMeta } from "./auth.controller";
import { sessionParamSchema } from "./auth.schema";
import { ApiError } from "../../utils/ApiError";
import { parse } from "../../utils/parse";

const handle =
  (fn: (req: Request, res: Response) => Promise<void>) => (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);

const me = (req: Request) => {
  if (!req.user) throw ApiError.unauthorized();
  return req.user.sub;
};

// ---- sign in, step two ----
export const loginTwoFactor = handle(async (req, res) => {
  res.json({ success: true, data: await authService.loginWithSecondFactor(req.body, sessionMeta(req)) });
});

// ---- two-factor settings ----
export const status = handle(async (req, res) => {
  res.json({ success: true, data: await twoFactor.status(me(req)) });
});

export const setup = handle(async (req, res) => {
  res.json({ success: true, data: await twoFactor.startSetup(me(req)) });
});

export const enable = handle(async (req, res) => {
  res.json({ success: true, data: await twoFactor.confirmSetup(me(req), req.body.code) });
});

export const disable = handle(async (req, res) => {
  const { password, code, recoveryCode } = req.body;
  await twoFactor.disable(me(req), password, { code, recoveryCode });
  res.json({ success: true });
});

export const regenerateCodes = handle(async (req, res) => {
  const { password, code, recoveryCode } = req.body;
  res.json({ success: true, data: await twoFactor.regenerateRecoveryCodes(me(req), password, { code, recoveryCode }) });
});

// ---- devices ----
// A POST, so the refresh token that marks the current device travels in the body and not in a web address.
export const listSessions = handle(async (req, res) => {
  res.json({ success: true, data: await sessions.listSessions(me(req), req.body.refreshToken) });
});

export const revokeSession = handle(async (req, res) => {
  const { sessionId } = parse(sessionParamSchema, req.params);
  await sessions.revokeSession(me(req), sessionId);
  res.json({ success: true });
});

export const revokeOthers = handle(async (req, res) => {
  res.json({ success: true, data: { signedOut: await sessions.revokeOtherSessions(me(req), req.body.refreshToken) } });
});
// ==========================================
// END OF FILE: backend/src/modules/auth/security.controller.ts
// ==========================================