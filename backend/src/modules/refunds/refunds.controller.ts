// ==========================================
// FILE: backend/src/modules/refunds/refunds.controller.ts
// PURPOSE: API handlers for buyer refunds, refund requests and the organiser's refund settings.
// ==========================================
import { Request, Response, NextFunction } from "express";
import * as service from "./refunds.service";
import { ApiError } from "../../utils/ApiError";
import { parse } from "../../utils/parse";
import { audit } from "../system/audit.service";
import { refundEventParamSchema, refundOrderParamSchema, refundRequestParamSchema } from "./refunds.schema";

export async function options(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { orderId } = parse(refundOrderParamSchema, req.params);
    res.json({ success: true, data: await service.getRefundOptions(req.user.sub, orderId) });
  } catch (err) {
    next(err);
  }
}

export async function request(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { orderId } = parse(refundOrderParamSchema, req.params);
    const data = await service.requestRefund(req.user.sub, orderId, req.body);
    if (data.mode === "REFUNDED") {
      await audit(req, { action: "refund.self", targetType: "order", targetId: orderId, summary: "The buyer refunded their own order" });
    }
    res.status(data.mode === "REQUESTED" ? 201 : 200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function mine(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    res.json({ success: true, data: await service.myRequests(req.user.sub) });
  } catch (err) {
    next(err);
  }
}

export async function cancel(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { requestId } = parse(refundRequestParamSchema, req.params);
    await service.cancelRequest(req.user.sub, requestId);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

export async function eventRefunds(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(refundEventParamSchema, req.params);
    res.json({ success: true, data: await service.getEventRefunds(req.user.sub, req.user.role, eventId) });
  } catch (err) {
    next(err);
  }
}

export async function settings(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(refundEventParamSchema, req.params);
    const data = await service.updateRefundSettings(req.user.sub, req.user.role, eventId, req.body);
    await audit(req, {
      action: "refund.settings",
      targetType: "event",
      targetId: eventId,
      summary: data.selfRefundHours === null ? "Switched off self-service refunds" : `Buyers may refund themselves until ${data.selfRefundHours} hours before the event`,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function decide(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { requestId } = parse(refundRequestParamSchema, req.params);
    const data = await service.decideRequest(req.user.sub, req.user.role, requestId, req.body);
    await audit(req, { action: "refund.decision", targetType: "refundRequest", targetId: requestId, summary: `Refund request ${data.status.toLowerCase()}` });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/refunds/refunds.controller.ts
// ==========================================