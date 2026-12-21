// ==========================================
// FILE: backend/src/modules/reviews/reviewsAdmin.routes.ts
// PURPOSE: Route for the admin's list of all reviews: /admin/reviews. Hiding or restoring one uses PATCH /events/:eventId/reviews/:reviewId.
// ==========================================
import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { paginationSchema } from "../../utils/pagination";
import { parse } from "../../utils/parse";
import { listAllReviews } from "./reviewsAdmin.service";

const router = Router();

const query = paginationSchema.extend({
  status: z.enum(["visible", "hidden"]).optional(),
  maxRating: z.coerce.number().int().min(1).max(5).optional(),
  q: z.string().trim().max(100).optional(),
});

router.get("/", authenticate, authorize("ADMIN"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, maxRating, q, ...pagination } = parse(query, req.query);
    const { items, total, page, limit } = await listAllReviews(pagination, { status, maxRating, q: q || undefined });
    res.setHeader("Cache-Control", "private, no-store"); // names and email addresses
    res.json({ success: true, data: items, meta: { total, page, limit } });
  } catch (err) {
    next(err);
  }
});

export default router;
// ==========================================
// END OF FILE: backend/src/modules/reviews/reviewsAdmin.routes.ts
// ==========================================