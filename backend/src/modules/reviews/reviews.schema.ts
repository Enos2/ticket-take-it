// ==========================================
// FILE: backend/src/modules/reviews/reviews.schema.ts
// PURPOSE: Validates writing a review and moderating one.
// ==========================================
import { z } from "zod";

export const saveReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  // Plain text only. An empty comment is the same as none.
  comment: z
    .string()
    .trim()
    .max(1000, "A comment can be at most 1000 characters")
    .optional()
    .transform((c) => (c ? c : undefined)),
});

export const hideReviewSchema = z.object({ hidden: z.boolean() });

export const reviewEventParamSchema = z.object({ eventId: z.string().min(1).max(64) });
export const reviewParamSchema = z.object({ eventId: z.string().min(1).max(64), reviewId: z.string().min(1).max(64) });

export type SaveReviewInput = z.infer<typeof saveReviewSchema>;
// ==========================================
// END OF FILE: backend/src/modules/reviews/reviews.schema.ts
// ==========================================