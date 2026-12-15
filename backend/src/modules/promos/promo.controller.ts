// ==========================================
// FILE: backend/src/modules/promos/promo.controller.ts
// PURPOSE: API handlers for promo codes.
// ==========================================
import { Request, Response, NextFunction } from "express";
import * as service from "./promo.service";
import { ApiError } from "../../utils/ApiError";
import { parse } from "../../utils/parse";
import { audit } from "../system/audit.service";
import { promoEventParamSchema, promoParamSchema } from "./promo.schema";

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(promoEventParamSchema, req.params);
    const data = await service.createPromo(req.user.sub, req.user.role, eventId, req.body);
    await audit(req, { action: "promo.create", targetType: "event", targetId: eventId, summary: `Created promo code ${data.code}` });
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(promoEventParamSchema, req.params);
    const data = await service.listPromos(req.user.sub, req.user.role, eventId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId, promoId } = parse(promoParamSchema, req.params);
    const data = await service.updatePromo(req.user.sub, req.user.role, eventId, promoId, req.body);
    await audit(req, { action: "promo.update", targetType: "event", targetId: eventId, summary: `Changed promo code ${data.code}` });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId, promoId } = parse(promoParamSchema, req.params);
    const data = await service.removePromo(req.user.sub, req.user.role, eventId, promoId);
    await audit(req, { action: "promo.remove", targetType: "event", targetId: eventId, summary: data.deleted ? "Deleted a promo code" : "Switched off a used promo code" });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function check(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(promoEventParamSchema, req.params);
    const data = await service.checkPromo(req.user.sub, eventId, req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/promos/promo.controller.ts
// ==========================================