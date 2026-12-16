// ==========================================
// FILE: backend/src/modules/promos/promo.routes.ts
// PURPOSE: Routes for promo codes: /events/:eventId/promos
// ==========================================
import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { promoCheckLimiter } from "../../middleware/rateLimit.middleware";
import { validate } from "../../middleware/validate.middleware";
import { checkPromoSchema, createPromoSchema, updatePromoSchema } from "./promo.schema";
import * as controller from "./promo.controller";

const router = Router({ mergeParams: true }); // mergeParams gives access to :eventId from the parent route

const manage = [authenticate, authorize("SELLER", "ADMIN")];

// Any signed-in buyer: preview what a code takes off. Limited per person, because codes could otherwise be guessed. Must stay above the /:promoId routes.
router.post("/check", authenticate, promoCheckLimiter, validate(checkPromoSchema), controller.check);

// Seller / admin: manage the codes of an event
router.get("/", ...manage, controller.list);
router.post("/", ...manage, validate(createPromoSchema), controller.create);
router.patch("/:promoId", ...manage, validate(updatePromoSchema), controller.update);
router.delete("/:promoId", ...manage, controller.remove);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/promos/promo.routes.ts
// ==========================================