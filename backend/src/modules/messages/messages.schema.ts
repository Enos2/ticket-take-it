// ==========================================
// FILE: backend/src/modules/messages/messages.schema.ts
// PURPOSE: Validates a message to ticket holders.
// ==========================================
import { z } from "zod";

export const MAX_MESSAGES_PER_DAY = 3;
export const MAX_RECIPIENTS = 5000;

export const sendMessageSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(3, "Write a subject of at least 3 characters")
    .max(120, "Keep the subject under 120 characters")
    .refine((s) => !/[\r\n]/.test(s), "The subject must be a single line"),
  body: z.string().trim().min(10, "Write at least 10 characters").max(2000, "Keep the message under 2000 characters"),
  // Sends one copy to the organiser only, to see how it looks. Not counted and not recorded.
  testOnly: z.boolean().default(false),
});

export const messageEventParamSchema = z.object({ eventId: z.string().min(1).max(64) });

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
// ==========================================
// END OF FILE: backend/src/modules/messages/messages.schema.ts
// ==========================================