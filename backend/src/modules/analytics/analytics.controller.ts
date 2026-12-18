// ==========================================
// FILE: backend/src/modules/analytics/analytics.controller.ts
// PURPOSE: API handler for an event's sales analytics.
// ==========================================
import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import * as service from "./analytics.service";
import { ApiError } from "../../utils/ApiError";
import { parse } from "../../utils/parse";

const paramSchema = z.object({ eventId: z.string().min(1).max(64) });

export async function eventSales(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(paramSchema, req.params);
    // Money figures for one organiser: never kept by a shared cache.
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ success: true, data: await service.eventAnalytics(req.user.sub, req.user.role, eventId) });
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/analytics/analytics.controller.ts
// ==========================================