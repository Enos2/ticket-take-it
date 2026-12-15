// ==========================================
// FILE: backend/src/modules/reviews/reviews.controller.ts
// PURPOSE: API handlers for event reviews.
// ==========================================
import { Request, Response, NextFunction } from "express";
import * as service from "./reviews.service";
import { ApiError } from "../../utils/ApiError";
import { paginationSchema } from "../../utils/pagination";
import { parse } from "../../utils/parse";
import { audit } from "../system/audit.service";
import { reviewEventParamSchema, reviewParamSchema } from "./reviews.schema";

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const { eventId } = parse(reviewEventParamSchema, req.params);
    const { summary, items, total, page, limit } = await service.listReviews(eventId, parse(paginationSchema, req.query));
    res.json({ success: true, data: { summary, items, total, page, limit } });
  } catch (err) {
    next(err);
  }
}

export async function mine(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(reviewEventParamSchema, req.params);
    res.json({ success: true, data: await service.myReview(req.user.sub, eventId) });
  } catch (err) {
    next(err);
  }
}

export async function save(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(reviewEventParamSchema, req.params);
    res.json({ success: true, data: await service.saveReview(req.user.sub, eventId, req.body) });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId } = parse(reviewEventParamSchema, req.params);
    await service.deleteMyReview(req.user.sub, eventId);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

export async function hide(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { eventId, reviewId } = parse(reviewParamSchema, req.params);
    await service.setReviewHidden(eventId, reviewId, req.body.hidden);
    await audit(req, {
      action: req.body.hidden ? "review.hide" : "review.restore",
      targetType: "event",
      targetId: eventId,
      summary: req.body.hidden ? "Took a review down" : "Put a review back",
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
// ==========================================
// END OF FILE: backend/src/modules/reviews/reviews.controller.ts
// ==========================================