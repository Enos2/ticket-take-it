// ==========================================
// FILE: backend/src/modules/privacy/privacy.routes.ts
// PURPOSE: Routes for a person's own data: /privacy
// ==========================================
import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { authLimiter } from "../../middleware/rateLimit.middleware";
import { validate } from "../../middleware/validate.middleware";
import { exportDataSchema } from "./privacy.schema";
import * as controller from "./privacy.controller";

const router = Router();

// A POST with the password, because it hands over a lot of personal data. Uses the strict limiter, like other password checks.
router.post("/export", authenticate, authLimiter, validate(exportDataSchema), controller.exportData);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/privacy/privacy.routes.ts
// ==========================================