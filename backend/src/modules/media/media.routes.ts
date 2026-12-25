// ==========================================
// FILE: backend/src/modules/media/media.routes.ts
// PURPOSE: Routes for the event gallery: /events/:eventId/media
// ==========================================
import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { galleryWriteLimiter } from "../../middleware/rateLimit.middleware";
import { validate } from "../../middleware/validate.middleware";
import { addMediaSchema, reorderMediaSchema } from "./media.schema";
import * as controller from "./media.controller";
import { signUpload } from "./media.upload";

const router = Router({ mergeParams: true }); // mergeParams gives access to :eventId from the parent route

const manage = [authenticate, authorize("SELLER", "ADMIN")];

// Public: the gallery of an event people can see
router.get("/", controller.listPublic);

// Seller / admin. "/manage" and "/order" must stay above "/:mediaId".
router.get("/manage", ...manage, controller.listManaged);
router.put("/order", ...manage, galleryWriteLimiter, validate(reorderMediaSchema), controller.reorder);
router.post("/upload-signature", ...manage, galleryWriteLimiter, signUpload);
router.post("/", ...manage, galleryWriteLimiter, validate(addMediaSchema), controller.add);
router.delete("/:mediaId", ...manage, galleryWriteLimiter, controller.remove);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/media/media.routes.ts
// ==========================================