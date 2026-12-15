// ==========================================
// FILE: backend/src/modules/media/media.controller.ts
// PURPOSE: API handlers for the event gallery.
// ==========================================
import { Request, Response, NextFunction } from "express";
import * as service from "./media.service";
import { ApiError } from "../../utils/ApiError";
import { parse } from "../../utils/parse";
import { audit } from "../system/audit.service";
import { mediaEventParamSchema, mediaParamSchema } from "./media.schema";

export async function listPublic(req: Request, res: Response, next: NextFunction) {
  try {
    const { eventId } = parse(mediaEventParamSchema, req.params);
    res.json({ success: true, data: await service.listPublicMedia(eventId) });
  } catch (err) {
    next(err);
  }
}

export async function listManaged(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(mediaEventParamSchema, req.params);
    res.json({ success: true, data: await service.listManagedMedia(req.user.sub, req.user.role, eventId) });
  } catch (err) {
    next(err);
  }
}

export async function add(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(mediaEventParamSchema, req.params);
    const data = await service.addMedia(req.user.sub, req.user.role, eventId, req.body);
    await audit(req, { action: "media.add", targetType: "event", targetId: eventId, summary: `Added a ${data.kind.toLowerCase()} to the gallery` });
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId, mediaId } = parse(mediaParamSchema, req.params);
    await service.removeMedia(req.user.sub, req.user.role, eventId, mediaId);
    await audit(req, { action: "media.remove", targetType: "event", targetId: eventId, summary: "Removed an item from the gallery" });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

export async function reorder(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(mediaEventParamSchema, req.params);
    await service.reorderMedia(req.user.sub, req.user.role, eventId, req.body.ids);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/media/media.controller.ts
// ==========================================