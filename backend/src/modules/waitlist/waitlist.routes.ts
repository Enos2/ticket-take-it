// ==========================================
// FILE: backend/src/modules/waitlist/waitlist.routes.ts
// PURPOSE: Routes for the waitlist: /events/:eventId/waitlist
// ==========================================
import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { waitlistLimiter } from "../../middleware/rateLimit.middleware";
import { validate } from "../../middleware/validate.middleware";
import { joinWaitlistSchema } from "./waitlist.schema";
import * as controller from "./waitlist.controller";

const router = Router({ mergeParams: true }); // mergeParams gives access to :eventId from the parent route

// Any signed-in buyer
router.get("/mine", authenticate, controller.mine); // my place in line. Must stay above the other GET
router.post("/", authenticate, waitlistLimiter, validate(joinWaitlistSchema), controller.join);
router.delete("/:entryId", authenticate, waitlistLimiter, controller.leave);

// Seller / admin: who is waiting
router.get("/", authenticate, authorize("SELLER", "ADMIN"), controller.list);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/waitlist/waitlist.routes.ts
// ==========================================