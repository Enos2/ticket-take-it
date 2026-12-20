// ==========================================
// FILE: backend/src/modules/privacy/privacy.controller.ts
// PURPOSE: API handler for downloading a copy of your own data.
// ==========================================
import { Request, Response, NextFunction } from "express";
import * as service from "./privacy.service";
import { ApiError } from "../../utils/ApiError";
import { audit } from "../system/audit.service";

export async function exportData(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const data = await service.buildExport(req.user.sub, req.body.password);
    await audit(req, { action: "privacy.export", targetType: "user", targetId: req.user.sub, summary: "Downloaded a copy of their own data" });

    // Personal data: never kept by a shared cache.
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/privacy/privacy.controller.ts
// ==========================================