// ==========================================
// FILE: backend/src/modules/waitlist/waitlist.schema.ts
// PURPOSE: Validates joining and leaving a waitlist.
// ==========================================
import { z } from "zod";

export const joinWaitlistSchema = z.object({
  quantity: z.number().int().min(1).max(10).default(1),
});

export const waitlistEventParamSchema = z.object({ eventId: z.string().min(1).max(64) });
export const waitlistEntryParamSchema = z.object({ eventId: z.string().min(1).max(64), entryId: z.string().min(1).max(64) });

export type JoinWaitlistInput = z.infer<typeof joinWaitlistSchema>;
// ==========================================
// END OF FILE: backend/src/modules/waitlist/waitlist.schema.ts
// ==========================================