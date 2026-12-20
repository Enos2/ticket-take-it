// ==========================================
// FILE: backend/src/modules/messages/messages.controller.ts
// PURPOSE: API handlers for messages to ticket holders.
// ==========================================
import { Request, Response, NextFunction } from "express";
import * as service from "./messages.service";
import { ApiError } from "../../utils/ApiError";
import { parse } from "../../utils/parse";
import { audit } from "../system/audit.service";
import { messageEventParamSchema } from "./messages.schema";

export async function audience(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(messageEventParamSchema, req.params);
    res.json({ success: true, data: await service.audience(req.user.sub, req.user.role, eventId) });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(messageEventParamSchema, req.params);
    res.json({ success: true, data: await service.listMessages(req.user.sub, req.user.role, eventId) });
  } catch (err) {
    next(err);
  }
}

export async function send(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(messageEventParamSchema, req.params);
    const result = await service.sendMessage(req.user.sub, req.user.role, eventId, req.body);

    if (!result.test) {
      await audit(req, {
        action: "event.message",
        targetType: "event",
        targetId: eventId,
        summary: `Messaged ${result.message.recipientCount} ticket holders of ${result.eventTitle}: ${result.message.subject}`,
      });
    }
    res.status(result.test ? 200 : 201).json({ success: true, data: result.test ? { test: true, delivered: result.delivered } : { test: false, ...result.message } });
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/messages/messages.controller.ts
// ==========================================