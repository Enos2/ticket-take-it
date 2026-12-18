// ==========================================
// FILE: backend/src/modules/analytics/analytics.routes.ts
// PURPOSE: Routes for sales analytics: /events/:eventId/analytics
// ==========================================
import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import * as controller from "./analytics.controller";

const router = Router({ mergeParams: true }); // mergeParams gives access to :eventId from the parent route

// Seller (owner) or admin only
router.get("/", authenticate, authorize("SELLER", "ADMIN"), controller.eventSales);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/analytics/analytics.routes.ts
// ==========================================