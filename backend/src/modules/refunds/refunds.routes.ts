// ==========================================
// FILE: backend/src/modules/refunds/refunds.routes.ts
// PURPOSE: Routes for buyer refunds and refund requests: /refunds
// ==========================================
import { Router } from "express";
import { authenticate, authorize, requireVerifiedEmail } from "../../middleware/auth.middleware";
import { paymentLimiter } from "../../middleware/rateLimit.middleware";
import { validate } from "../../middleware/validate.middleware";
import { refundDecisionSchema, refundSettingsSchema, requestRefundSchema } from "./refunds.schema";
import * as controller from "./refunds.controller";

const router = Router();

const organiser = [authenticate, authorize("SELLER", "ADMIN")];

// Buyer
router.get("/orders/:orderId", authenticate, controller.options); // what can I do about this order?
router.post("/orders/:orderId/request", authenticate, requireVerifiedEmail, paymentLimiter, validate(requestRefundSchema), controller.request);
router.get("/mine", authenticate, controller.mine);
router.delete("/requests/:requestId", authenticate, controller.cancel);

// Organiser (and admin)
router.get("/events/:eventId", ...organiser, controller.eventRefunds);
router.put("/events/:eventId/settings", ...organiser, validate(refundSettingsSchema), controller.settings);
router.post("/requests/:requestId/decision", ...organiser, validate(refundDecisionSchema), controller.decide);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/refunds/refunds.routes.ts
// ==========================================