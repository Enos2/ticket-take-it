// ==========================================
// FILE: backend/src/modules/tax/tax.schema.ts
// PURPOSE: Validates the tax settings an organiser saves and the period of a tax report.
// ==========================================
import { z } from "zod";
import { isDay, isValidPin, normalisePin } from "./tax.rules";

export const MAX_REPORT_DAYS = 366;

export const taxSettingsSchema = z
  .object({
    kraPin: z
      .string()
      .trim()
      .max(20)
      .transform((p) => (p ? normalisePin(p) : null))
      .nullable()
      .optional(),
    vatRegistered: z.boolean(),
    vatRatePercent: z.number().min(0).max(50).multipleOf(0.01).default(16),
  })
  .superRefine((d, ctx) => {
    if (d.kraPin && !isValidPin(d.kraPin)) {
      ctx.addIssue({ code: "custom", path: ["kraPin"], message: "A KRA PIN is a letter, 9 digits and a letter, for example P051234567Z" });
    }
    if (d.vatRegistered && !d.kraPin) {
      ctx.addIssue({ code: "custom", path: ["kraPin"], message: "Enter your KRA PIN to charge VAT" });
    }
  });

export const reportQuerySchema = z
  .object({
    from: z.string().refine(isDay, "Use a date like 2026-12-01").optional(),
    to: z.string().refine(isDay, "Use a date like 2026-12-31").optional(),
  })
  .refine((d) => !d.from || !d.to || d.from <= d.to, { message: "The start must not be after the end", path: ["from"] });

export type TaxSettingsInput = z.infer<typeof taxSettingsSchema>;
export type ReportQuery = z.infer<typeof reportQuerySchema>;
// ==========================================
// END OF FILE: backend/src/modules/tax/tax.schema.ts
// ==========================================