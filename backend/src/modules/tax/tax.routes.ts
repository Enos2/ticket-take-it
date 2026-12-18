// ==========================================
// FILE: backend/src/modules/tax/tax.routes.ts
// PURPOSE: Routes for an organiser's tax settings and VAT report: /tax
// ==========================================
import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { taxSettingsSchema } from "./tax.schema";
import * as controller from "./tax.controller";

const router = Router();

// Organisers only. Admins have no organiser account, so they have no tax settings of their own.
router.use(authenticate, authorize("SELLER"));

router.get("/settings", controller.getSettings);
router.put("/settings", validate(taxSettingsSchema), controller.saveSettings);
router.get("/report", controller.report);
router.get("/report.csv", controller.reportCsv);

export default router;
// ==========================================
// END OF FILE: backend/src/modules/tax/tax.routes.ts
// ==========================================