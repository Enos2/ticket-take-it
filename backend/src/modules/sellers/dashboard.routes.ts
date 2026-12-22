// ==========================================
// FILE: backend/src/modules/sellers/dashboard.routes.ts
// PURPOSE: Route for the organiser's overview: /sellers/dashboard
// ==========================================
import { Router, Request, Response, NextFunction } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { ApiError } from "../../utils/ApiError";
import { sellerDashboard } from "./dashboard.service";

const router = Router();

router.get("/", authenticate, authorize("SELLER"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw ApiError.unauthorized();
    res.setHeader("Cache-Control", "private, no-store"); // money figures
    res.json({ success: true, data: await sellerDashboard(req.user.sub) });
  } catch (err) {
    next(err);
  }
});

export default router;
// ==========================================
// END OF FILE: backend/src/modules/sellers/dashboard.routes.ts
// ==========================================