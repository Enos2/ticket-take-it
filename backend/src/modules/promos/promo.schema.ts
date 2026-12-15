// ==========================================
// FILE: backend/src/modules/promos/promo.schema.ts
// PURPOSE: Validates creating, editing and checking promo codes.
// ==========================================
import { z } from "zod";

export const promoCodeText = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{3,32}$/, "A code is 3 to 32 letters, numbers, dashes or underscores");

const isoDate = z.string().datetime({ offset: true });

export const createPromoSchema = z
  .object({
    code: promoCodeText,
    percentOff: z.number().int().min(1).max(100).optional(),
    amountOffCents: z.number().int().min(1).max(100_000_000).optional(),
    maxUses: z.number().int().min(1).max(1_000_000).optional(), // empty means no limit
    perUserLimit: z.number().int().min(1).max(100).nullable().default(1), // null means a buyer can use it any number of times
    startsAt: isoDate.optional(),
    endsAt: isoDate.optional(),
  })
  .refine((d) => (d.percentOff !== undefined) !== (d.amountOffCents !== undefined), {
    message: "Set either percentOff or amountOffCents, not both",
    path: ["percentOff"],
  })
  .refine((d) => !d.startsAt || !d.endsAt || new Date(d.endsAt) > new Date(d.startsAt), {
    message: "endsAt must be after startsAt",
    path: ["endsAt"],
  });

export const updatePromoSchema = z
  .object({
    isActive: z.boolean().optional(),
    maxUses: z.number().int().min(1).max(1_000_000).nullable().optional(),
    perUserLimit: z.number().int().min(1).max(100).nullable().optional(),
    endsAt: isoDate.nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: "Nothing to change" });

export const checkPromoSchema = z.object({
  code: promoCodeText,
  items: z
    .array(z.object({ ticketTypeId: z.string().min(1).max(64), quantity: z.number().int().positive().max(100) }))
    .min(1)
    .max(10),
});

export const promoEventParamSchema = z.object({ eventId: z.string().min(1).max(64) });
export const promoParamSchema = z.object({ eventId: z.string().min(1).max(64), promoId: z.string().min(1).max(64) });

export type CreatePromoInput = z.infer<typeof createPromoSchema>;
export type UpdatePromoInput = z.infer<typeof updatePromoSchema>;
export type CheckPromoInput = z.infer<typeof checkPromoSchema>;
// ==========================================
// END OF FILE: backend/src/modules/promos/promo.schema.ts
// ==========================================