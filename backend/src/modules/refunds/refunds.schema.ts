// ==========================================
// FILE: backend/src/modules/refunds/refunds.schema.ts
// PURPOSE: Validates refund requests, organiser settings and decisions.
// ==========================================
import { z } from "zod";

export const refundOrderParamSchema = z.object({ orderId: z.string().min(1).max(64) });
export const refundEventParamSchema = z.object({ eventId: z.string().min(1).max(64) });
export const refundRequestParamSchema = z.object({ requestId: z.string().min(1).max(64) });

// The buyer's reason is only needed when the organiser has to decide.
export const requestRefundSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

// Buyers may refund themselves until this many hours before the start. null switches self-service refunds off.
export const refundSettingsSchema = z.object({
  selfRefundHours: z.number().int().min(0).max(720).nullable(),
});

export const refundDecisionSchema = z.object({
  decision: z.enum(["APPROVE", "DECLINE"]),
  note: z.string().trim().max(500).optional(),
});

export type RequestRefundInput = z.infer<typeof requestRefundSchema>;
export type RefundSettingsInput = z.infer<typeof refundSettingsSchema>;
export type RefundDecisionInput = z.infer<typeof refundDecisionSchema>;
// ==========================================
// END OF FILE: backend/src/modules/refunds/refunds.schema.ts
// ==========================================