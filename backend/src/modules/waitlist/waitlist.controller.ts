// ==========================================
// FILE: backend/src/modules/waitlist/waitlist.controller.ts
// PURPOSE: API handlers for the waitlist.
// ==========================================
import { Request, Response, NextFunction } from "express";
import * as service from "./waitlist.service";
import { ApiError } from "../../utils/ApiError";
import { parse } from "../../utils/parse";
import { waitlistEntryParamSchema, waitlistEventParamSchema } from "./waitlist.schema";

export async function join(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(waitlistEventParamSchema, req.params);
    const data = await service.joinWaitlist(req.user.sub, eventId, req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function mine(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(waitlistEventParamSchema, req.params);
    const data = await service.getMyEntry(req.user.sub, eventId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function leave(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId, entryId } = parse(waitlistEntryParamSchema, req.params);
    await service.leaveWaitlist(req.user.sub, eventId, entryId);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(waitlistEventParamSchema, req.params);
    const data = await service.listForEvent(req.user.sub, req.user.role, eventId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/waitlist/waitlist.controller.ts
// ==========================================