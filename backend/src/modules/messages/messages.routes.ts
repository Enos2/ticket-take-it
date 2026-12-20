// ==========================================
// FILE: backend/src/modules/messages/messages.routes.ts
// PURPOSE: Routes for messages to ticket holders: /events/:eventId/messages
// ==========================================
import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { messageLimiter } from "../../middleware/rateLimit.middleware";
import { validate } from "../../middleware/validate.middleware";
import { sendMessageSchema } from "./messages.schema";
import * as controller from "./messages.controller";

const router = Router({ mergeParams: true }); // mergeParams gives access to :eventId from the parent route

// Seller (owner) or admin only
router.use(authenticate, authorize("SELLER", "ADMIN"));

router.get("/", controller.list);
router.get("/audience", controller.audience);
router.post("/", messageLimiter, validate(sendMessageSchema), controller.send);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/messages/messages.routes.ts
// ==========================================