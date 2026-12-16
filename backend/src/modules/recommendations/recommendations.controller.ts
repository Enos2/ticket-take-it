// ==========================================
// FILE: backend/src/modules/recommendations/recommendations.controller.ts
// PURPOSE: API handler for "events you might like".
// ==========================================
import { Request, Response, NextFunction } from "express";
import * as service from "./recommendations.service";
import { ApiError } from "../../utils/ApiError";

export async function recommended(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    // Different for every person, so no shared cache may keep it.
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ success: true, data: await service.recommendedFor(req.user.sub) });
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/recommendations/recommendations.controller.ts
// ==========================================