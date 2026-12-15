// ==========================================
// FILE: backend/src/modules/media/media.routes.ts
// PURPOSE: Routes for the event gallery: /events/:eventId/media
// ==========================================
import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { addMediaSchema, reorderMediaSchema } from "./media.schema";
import * as controller from "./media.controller";

const router = Router({ mergeParams: true }); // mergeParams gives access to :eventId from the parent route

const manage = [authenticate, authorize("SELLER", "ADMIN")];

// Public: the gallery of an event people can see
router.get("/", controller.listPublic);

// Seller / admin. "/manage" and "/order" must stay above "/:mediaId".
router.get("/manage", ...manage, controller.listManaged);
router.put("/order", ...manage, validate(reorderMediaSchema), controller.reorder);
router.post("/", ...manage, validate(addMediaSchema), controller.add);
router.delete("/:mediaId", ...manage, controller.remove);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/media/media.routes.ts
// ==========================================