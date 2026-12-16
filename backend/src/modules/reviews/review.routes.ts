// ==========================================
// FILE: backend/src/modules/reviews/reviews.routes.ts
// PURPOSE: Routes for event reviews: /events/:eventId/reviews
// ==========================================
import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { reviewWriteLimiter } from "../../middleware/rateLimit.middleware";
import { validate } from "../../middleware/validate.middleware";
import { hideReviewSchema, saveReviewSchema } from "./reviews.schema";
import * as controller from "./reviews.controller";

const router = Router({ mergeParams: true }); // mergeParams gives access to :eventId from the parent route

// Public: the reviews and the rating summary
router.get("/", controller.list);

// Signed-in people: can I review, write or change my review, delete it. "/mine" must stay above "/:reviewId".
router.get("/mine", authenticate, controller.mine);
router.put("/", authenticate, reviewWriteLimiter, validate(saveReviewSchema), controller.save);
router.delete("/", authenticate, reviewWriteLimiter, controller.remove);

// Admin: take a review down or put it back
router.patch("/:reviewId", authenticate, authorize("ADMIN"), validate(hideReviewSchema), controller.hide);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/reviews/reviews.routes.ts
// ==========================================