// ==========================================
// FILE: backend/src/modules/tax/tax.controller.ts
// PURPOSE: API handlers for tax settings and the VAT report.
// ==========================================
import { Request, Response, NextFunction } from "express";
import * as service from "./tax.service";
import { ApiError } from "../../utils/ApiError";
import { parse } from "../../utils/parse";
import { audit } from "../system/audit.service";
import { reportQuerySchema } from "./tax.schema";

const me = (req: Request) => {
  if (!req.user) throw ApiError.unauthorized();
  return req.user.sub;
};

export async function getSettings(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ success: true, data: await service.getSettings(me(req)) });
  } catch (err) {
    next(err);
  }
}

export async function saveSettings(req: Request, res: Response, next: NextFunction) {
  try {
    const { sellerId, settings } = await service.saveSettings(me(req), req.body);
    await audit(req, {
      action: "tax.settings",
      targetType: "seller",
      targetId: sellerId,
      summary: settings.vatRegistered ? `VAT on at ${settings.vatRatePercent}% with PIN ${settings.kraPin}` : "VAT off",
    });
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
}

export async function report(req: Request, res: Response, next: NextFunction) {
  try {
    const query = parse(reportQuerySchema, req.query);
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ success: true, data: await service.taxReport(me(req), query) });
  } catch (err) {
    next(err);
  }
}

export async function reportCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const query = parse(reportQuerySchema, req.query);
    const data = await service.taxReport(me(req), query);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="vat-report-${data.period.from}-to-${data.period.to}.csv"`);
    // A byte order mark, so Excel reads names with accents correctly.
    res.send("\uFEFF" + service.reportToCsv(data));
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/tax/tax.controller.ts
// ==========================================